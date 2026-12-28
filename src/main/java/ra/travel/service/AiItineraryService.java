package ra.travel.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.ItineraryDtos.ActivityDto;
import ra.travel.dto.ItineraryDtos.GenerateItineraryRequest;
import ra.travel.dto.ItineraryDtos.GenerateItineraryResponse;
import ra.travel.entity.ItineraryActivityEntity;
import ra.travel.entity.TripEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.ItineraryActivityRepository;
import ra.travel.repository.TripRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class AiItineraryService {

    private static final Logger log = LoggerFactory.getLogger(AiItineraryService.class);

    private final ItineraryActivityRepository activityRepository;
    private final TripRepository tripRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String apiKey;
    private final String model;
    private final String endpoint;

    public AiItineraryService(
            ItineraryActivityRepository activityRepository,
            TripRepository tripRepository,
            ObjectMapper objectMapper,
            @Value("${app.ai.api-key:}") String apiKey,
            @Value("${app.ai.model:gemini-2.5-flash}") String model,
            @Value("${app.ai.endpoint:https://generativelanguage.googleapis.com/v1beta/models}") String endpoint) {
        this.activityRepository = activityRepository;
        this.tripRepository = tripRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model;
        this.endpoint = endpoint;
    }

    @Transactional(readOnly = true)
    public List<ActivityDto> getItinerary(Long tripId) {
        if (!tripRepository.existsById(tripId)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId);
        }
        return activityRepository.findByTripIdOrderByDayNumberAscSortOrderAsc(tripId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public GenerateItineraryResponse generateItinerary(Long tripId, GenerateItineraryRequest req) {
        TripEntity trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId));

        String destination = req != null && req.destination() != null ? req.destination() : trip.getDestination();
        LocalDate start = req != null && req.startDate() != null ? req.startDate() : trip.getStartDate();
        LocalDate end = req != null && req.endDate() != null ? req.endDate() : trip.getEndDate();
        long budget = req != null && req.totalBudget() != null ? req.totalBudget() : trip.getTotalBudget();
        int members = req != null && req.memberCount() != null ? req.memberCount() : trip.getMemberCount();
        List<String> prefs = req != null && req.preferences() != null && !req.preferences().isEmpty()
                ? req.preferences()
                : trip.getPreferences();

        int numDays = (int) Math.max(1, Math.min(7, ChronoUnit.DAYS.between(start, end) + 1));

        String source = "LOCAL_FALLBACK";
        List<ItineraryActivityEntity> generated = null;

        if (!apiKey.isBlank()) {
            try {
                generated = callGeminiApi(trip, destination, numDays, budget, members, prefs);
                if (generated != null && !generated.isEmpty()) {
                    source = "GEMINI_AI";
                }
            } catch (Exception ex) {
                log.warn("Không gọi được Gemini API, chuyển sang chế độ tạo lịch trình dự phòng: {}", ex.getMessage());
            }
        }

        if (generated == null || generated.isEmpty()) {
            generated = buildFallbackItinerary(trip, destination, numDays, budget, prefs);
        }

        activityRepository.deleteByTripId(tripId);
        List<ItineraryActivityEntity> saved = activityRepository.saveAll(generated);
        return new GenerateItineraryResponse(
                tripId,
                source,
                saved.stream().map(this::toDto).toList()
        );
    }

    private List<ItineraryActivityEntity> callGeminiApi(
            TripEntity trip,
            String destination,
            int numDays,
            long budget,
            int members,
            List<String> prefs) throws Exception {

        String prompt = """
                Hãy tạo lịch trình du lịch %d ngày tại "%s" cho %d người, tổng ngân sách %d VND, sở thích: %s.
                CHỈ trả về một JSON array (không markdown, không giải thích), mỗi phần tử có đúng các trường:
                day (số nguyên từ 1 đến %d), time (VD: "08:30 - 10:30"), title (tiếng Việt), description (tiếng Việt ngắn gọn),
                cost (số nguyên VND), travelDuration (VD: "15 phút di chuyển"), category (một trong: "Tham quan", "Ẩm thực", "Lưu trú", "Di chuyển", "Mua sắm"),
                lng (kinh độ số thực gần %s), lat (vĩ độ số thực gần %s), address (địa chỉ tiếng Việt).
                """.formatted(
                numDays, destination, members, budget,
                prefs != null && !prefs.isEmpty() ? String.join(", ", prefs) : "Khám phá",
                numDays, trip.getCenterLng(), trip.getCenterLat()
        );

        String requestBody = objectMapper.writeValueAsString(Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("responseMimeType", "application/json")
        ));

        String url = endpoint + "/" + model + ":generateContent";
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Gemini API HTTP " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        String rawText = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
        if (rawText.isBlank()) {
            return List.of();
        }
        String cleaned = rawText.replaceAll("(?s)```json|```", "").trim();
        JsonNode array = objectMapper.readTree(cleaned);
        if (!array.isArray()) {
            return List.of();
        }

        List<ItineraryActivityEntity> list = new ArrayList<>();
        int order = 1;
        for (JsonNode node : array) {
            ItineraryActivityEntity e = new ItineraryActivityEntity();
            e.setTripId(trip.getId());
            e.setDayNumber(Math.max(1, Math.min(numDays, node.path("day").asInt(1))));
            e.setTimeRange(node.path("time").asText("09:00 - 11:00"));
            e.setTitle(node.path("title").asText("Điểm tham quan"));
            e.setDescription(node.path("description").asText(""));
            e.setCost(Math.max(0L, node.path("cost").asLong(0L)));
            e.setTravelDuration(node.path("travelDuration").asText("15 phút di chuyển"));
            e.setCategory(node.path("category").asText("Tham quan"));
            double lng = node.path("lng").asDouble(trip.getCenterLng());
            double lat = node.path("lat").asDouble(trip.getCenterLat());
            e.setLng(lng != 0 ? lng : trip.getCenterLng());
            e.setLat(lat != 0 ? lat : trip.getCenterLat());
            e.setAddress(node.path("address").asText(destination));
            e.setSortOrder(order++);
            list.add(e);
        }
        return list;
    }

    private List<ItineraryActivityEntity> buildFallbackItinerary(
            TripEntity trip,
            String destination,
            int numDays,
            long budget,
            List<String> prefs) {
        String shortDest = destination.split(",")[0].trim();
        String prefText = prefs != null && !prefs.isEmpty() ? String.join(", ", prefs) : "Khám phá";
        long perSlotCost = Math.max(100000L, Math.round((budget * 0.5) / (numDays * 2.0)));

        List<ItineraryActivityEntity> list = new ArrayList<>();
        int order = 1;
        for (int day = 1; day <= numDays; day++) {
            ItineraryActivityEntity morning = new ItineraryActivityEntity();
            morning.setTripId(trip.getId());
            morning.setDayNumber(day);
            morning.setTimeRange("08:30 - 11:00");
            morning.setTitle("Khám phá điểm nổi bật " + shortDest + " (Ngày " + day + ")");
            morning.setDescription("Hoạt động buổi sáng phù hợp sở thích: " + prefText + ".");
            morning.setCost(perSlotCost);
            morning.setTravelDuration("15 phút di chuyển");
            morning.setCategory("Tham quan");
            morning.setLng(trip.getCenterLng() + (day - 1) * 0.005);
            morning.setLat(trip.getCenterLat() + (day - 1) * 0.003);
            morning.setAddress("Trung tâm " + destination);
            morning.setSortOrder(order++);
            list.add(morning);

            ItineraryActivityEntity lunch = new ItineraryActivityEntity();
            lunch.setTripId(trip.getId());
            lunch.setDayNumber(day);
            lunch.setTimeRange("12:00 - 13:30");
            lunch.setTitle("Ẩm thực địa phương " + shortDest + " — Ngày " + day);
            lunch.setDescription("Thưởng thức món đặc sản nổi tiếng theo ngân sách chuyến đi.");
            lunch.setCost(Math.round(perSlotCost * 0.8));
            lunch.setTravelDuration("10 phút di chuyển");
            lunch.setCategory("Ẩm thực");
            lunch.setLng(trip.getCenterLng() - (day - 1) * 0.004);
            lunch.setLat(trip.getCenterLat() - (day - 1) * 0.002);
            lunch.setAddress(destination);
            lunch.setSortOrder(order++);
            list.add(lunch);
        }
        return list;
    }

    private ActivityDto toDto(ItineraryActivityEntity e) {
        return new ActivityDto(
                e.getId(),
                e.getTripId(),
                e.getDayNumber(),
                e.getTimeRange(),
                e.getTitle(),
                e.getDescription(),
                e.getCost(),
                e.getTravelDuration(),
                e.getCategory(),
                e.getLng(),
                e.getLat(),
                e.getAddress(),
                e.getSortOrder()
        );
    }
}
