package ra.travel.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.ItineraryDtos.ActivityDto;
import ra.travel.dto.ItineraryDtos.AiEditProposalResponse;
import ra.travel.dto.ItineraryDtos.GenerateItineraryRequest;
import ra.travel.dto.ItineraryDtos.GenerateItineraryResponse;
import ra.travel.dto.ItineraryDtos.ItinerarySummaryResponse;
import ra.travel.dto.ItineraryDtos.SaveItineraryRequest;
import ra.travel.entity.ExpenseEntity;
import ra.travel.entity.ItineraryActivityEntity;
import ra.travel.entity.TripEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.ExpenseRepository;
import ra.travel.repository.ItineraryActivityRepository;
import ra.travel.repository.TripRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class AiItineraryService {

    private static final Logger log = LoggerFactory.getLogger(AiItineraryService.class);

    private final ItineraryActivityRepository activityRepository;
    private final TripRepository tripRepository;
    private final ExpenseRepository expenseRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String apiKey;
    private final String model;
    private final String endpoint;

    public AiItineraryService(
            ItineraryActivityRepository activityRepository,
            TripRepository tripRepository,
            ExpenseRepository expenseRepository,
            ObjectMapper objectMapper,
            @Value("${app.ai.api-key:}") String apiKey,
            @Value("${app.ai.model:gemini-2.5-flash}") String model,
            @Value("${app.ai.endpoint:https://generativelanguage.googleapis.com/v1beta/models}") String endpoint) {
        this.activityRepository = activityRepository;
        this.tripRepository = tripRepository;
        this.expenseRepository = expenseRepository;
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

    @Transactional(readOnly = true)
    public ItinerarySummaryResponse getItinerarySummary(Long tripId) {
        TripEntity trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId));

        List<ItineraryActivityEntity> activities =
                activityRepository.findByTripIdOrderByDayNumberAscSortOrderAsc(tripId);
        List<ExpenseEntity> expenses =
                expenseRepository.findByTripIdOrderByExpenseDateDescCreatedAtDesc(tripId);

        Map<Integer, Long> costByDay = new LinkedHashMap<>();
        Map<String, Long> costByCategory = new LinkedHashMap<>();
        long estimatedCost = 0L;

        for (ItineraryActivityEntity a : activities) {
            estimatedCost += a.getCost();
            costByDay.merge(a.getDayNumber(), a.getCost(), Long::sum);
            costByCategory.merge(a.getCategory(), a.getCost(), Long::sum);
        }

        long recordedCost = expenses.stream().mapToLong(ExpenseEntity::getAmount).sum();
        long effectiveUsed = Math.max(estimatedCost, recordedCost);
        long remaining = trip.getTotalBudget() - effectiveUsed;

        return new ItinerarySummaryResponse(
                tripId,
                trip.getTotalBudget(),
                estimatedCost,
                recordedCost,
                remaining,
                costByDay,
                costByCategory
        );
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

    @Transactional(readOnly = true)
    public AiEditProposalResponse proposeNaturalLanguageEdit(Long tripId, String instruction) {
        TripEntity trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId));

        List<ItineraryActivityEntity> current = activityRepository
                .findByTripIdOrderByDayNumberAscSortOrderAsc(tripId);
        List<ActivityDto> currentDtos = current.stream().map(this::toDto).toList();
        long currentActivityCost = currentDtos.stream().mapToLong(ActivityDto::cost).sum();

        if (!apiKey.isBlank()) {
            try {
                AiEditProposalResponse geminiProposal = callGeminiEditApi(trip, currentDtos, instruction, currentActivityCost);
                if (geminiProposal != null) {
                    return geminiProposal;
                }
            } catch (Exception ex) {
                log.warn("Không gọi được Gemini API cho chỉnh sửa ngôn ngữ tự nhiên: {}", ex.getMessage());
            }
        }

        return buildFallbackEditProposal(trip, currentDtos, instruction, currentActivityCost);
    }

    @Transactional
    public List<ActivityDto> replaceItinerary(Long tripId, SaveItineraryRequest request) {
        TripEntity trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId));

        if (request.totalBudget() != null && request.totalBudget() >= 0) {
            trip.setTotalBudget(request.totalBudget());
            tripRepository.save(trip);
        }

        activityRepository.deleteByTripId(tripId);
        List<ItineraryActivityEntity> toSave = new ArrayList<>();
        int order = 1;
        if (request.activities() != null) {
            for (ActivityDto dto : request.activities()) {
                ItineraryActivityEntity e = new ItineraryActivityEntity();
                e.setTripId(tripId);
                e.setDayNumber(Math.max(1, dto.day()));
                e.setTimeRange(dto.time() != null ? dto.time() : "09:00 - 11:00");
                e.setTitle(dto.title() != null ? dto.title() : "Hoạt động");
                e.setDescription(dto.description() != null ? dto.description() : "");
                e.setCost(Math.max(0L, dto.cost()));
                e.setTravelDuration(dto.travelDuration());
                e.setCategory(dto.category() != null ? dto.category() : "Tham quan");
                e.setLng(dto.lng() != 0 ? dto.lng() : trip.getCenterLng());
                e.setLat(dto.lat() != 0 ? dto.lat() : trip.getCenterLat());
                e.setAddress(dto.address() != null ? dto.address() : trip.getDestination());
                e.setSortOrder(order++);
                toSave.add(e);
            }
        }
        return activityRepository.saveAll(toSave).stream().map(this::toDto).toList();
    }

    private AiEditProposalResponse callGeminiEditApi(
            TripEntity trip,
            List<ActivityDto> currentDtos,
            String instruction,
            long currentActivityCost) throws Exception {

        String currentJson = objectMapper.writeValueAsString(currentDtos);
        String prompt = """
                Người dùng muốn chỉnh sửa lịch trình chuyến đi "%s" (%s, tổng ngân sách hiện tại %d VND) với yêu cầu:
                "%s"
                Lịch trình hiện tại (JSON): %s

                CHỈ trả về một JSON object (không markdown) với các trường:
                - explanation (tiếng Việt giải thích ngắn gọn thay đổi)
                - previewTitle (tóm tắt 1 dòng thay đổi và tác động chi phí)
                - proposedTotalBudget (số nguyên VND, giữ nguyên %d nếu không yêu cầu đổi tổng ngân sách)
                - activities (mảng JSON các hoạt động sau chỉnh sửa, mỗi phần tử có: day, time, title, description, cost, travelDuration, category, lng, lat, address).
                """.formatted(trip.getTitle(), trip.getDestination(), trip.getTotalBudget(), instruction, currentJson, trip.getTotalBudget());

        String requestBody = objectMapper.writeValueAsString(Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("responseMimeType", "application/json")
        ));

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint + "/" + model + ":generateContent"))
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
        if (rawText.isBlank()) return null;

        JsonNode obj = objectMapper.readTree(rawText.replaceAll("(?s)```json|```", "").trim());
        JsonNode arr = obj.path("activities");
        if (!arr.isArray()) return null;

        List<ActivityDto> proposed = new ArrayList<>();
        int order = 1;
        for (JsonNode node : arr) {
            proposed.add(new ActivityDto(
                    null,
                    trip.getId(),
                    Math.max(1, node.path("day").asInt(1)),
                    node.path("time").asText("09:00 - 11:00"),
                    node.path("title").asText("Hoạt động"),
                    node.path("description").asText(""),
                    Math.max(0L, node.path("cost").asLong(0L)),
                    node.path("travelDuration").asText("15 phút di chuyển"),
                    node.path("category").asText("Tham quan"),
                    node.path("lng").asDouble(trip.getCenterLng()),
                    node.path("lat").asDouble(trip.getCenterLat()),
                    node.path("address").asText(trip.getDestination()),
                    order++
            ));
        }

        long newCost = proposed.stream().mapToLong(ActivityDto::cost).sum();
        long proposedTotal = obj.path("proposedTotalBudget").asLong(trip.getTotalBudget());
        return new AiEditProposalResponse(
                obj.path("explanation").asText("Đã cập nhật lịch trình theo yêu cầu."),
                obj.path("previewTitle").asText("Lịch trình đề xuất mới"),
                newCost - currentActivityCost,
                proposedTotal,
                proposed,
                "GEMINI_AI"
        );
    }

    private AiEditProposalResponse buildFallbackEditProposal(
            TripEntity trip,
            List<ActivityDto> currentDtos,
            String instruction,
            long currentActivityCost) {

        String lower = instruction.toLowerCase();
        List<ActivityDto> updated = new ArrayList<>();

        if (lower.contains("5 triệu") || lower.contains("giảm ngân sách")) {
            for (ActivityDto a : currentDtos) {
                updated.add(new ActivityDto(
                        a.id(), a.tripId(), a.day(), a.time(), a.title(), a.description(),
                        Math.round(a.cost() * 0.45), a.travelDuration(), a.category(),
                        a.lng(), a.lat(), a.address(), a.sortOrder()
                ));
            }
            long newCost = updated.stream().mapToLong(ActivityDto::cost).sum();
            return new AiEditProposalResponse(
                    "Đã cân đối lại chi phí các hoạt động để phù hợp mức ngân sách 5.000.000 ₫.",
                    "Ngân sách mới: 5.000.000 ₫ • Tối ưu chi phí hoạt động",
                    newCost - currentActivityCost,
                    5000000L,
                    updated,
                    "LOCAL_FALLBACK"
            );
        }

        if (lower.contains("nhà hàng") || lower.contains("bữa trưa")) {
            boolean replaced = false;
            for (ActivityDto a : currentDtos) {
                if (!replaced && "Ẩm thực".equals(a.category())) {
                    replaced = true;
                    updated.add(new ActivityDto(
                            a.id(), a.tripId(), a.day(), a.time(),
                            "Quán Cơm Niêu Hương Việt (Đặc sản địa phương)",
                            "Cơm niêu nóng hổi chuẩn vị địa phương, giá hợp lý cho cả nhóm.",
                            Math.max(150000L, Math.round(a.cost() * 0.65)),
                            a.travelDuration(), a.category(), a.lng(), a.lat(), a.address(), a.sortOrder()
                    ));
                } else {
                    updated.add(a);
                }
            }
            long newCost = updated.stream().mapToLong(ActivityDto::cost).sum();
            return new AiEditProposalResponse(
                    "Đã đề xuất thay thế bằng quán ăn địa phương có chi phí tiết kiệm hơn.",
                    "Quán Cơm Niêu Hương Việt — tối ưu chi phí ăn uống",
                    newCost - currentActivityCost,
                    trip.getTotalBudget(),
                    updated,
                    "LOCAL_FALLBACK"
            );
        }

        updated.addAll(currentDtos);
        int lastDay = currentDtos.stream().mapToInt(ActivityDto::day).max().orElse(1);
        updated.add(new ActivityDto(
                null, trip.getId(), lastDay, "14:00 - 16:00",
                "Điểm tham quan bổ sung tại " + trip.getDestination().split(",")[0],
                "Hoạt động được bổ sung theo yêu cầu ngôn ngữ tự nhiên của bạn.",
                180000L, "15 phút di chuyển", "Tham quan",
                trip.getCenterLng() + 0.008, trip.getCenterLat() + 0.004,
                trip.getDestination(), updated.size() + 1
        ));
        return new AiEditProposalResponse(
                "Đã bổ sung thêm một điểm tham quan vào Ngày " + lastDay + " của lịch trình.",
                "Ngày " + lastDay + ": Điểm tham quan bổ sung (+180.000 ₫)",
                180000L,
                trip.getTotalBudget(),
                updated,
                "LOCAL_FALLBACK"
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
