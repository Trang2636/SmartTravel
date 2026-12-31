package ra.travel.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.BudgetAndPreferenceDtos.UpdateBudgetRequest;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;
import ra.travel.entity.TripEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.TripRepository;

@Service
public class TripService {

    private static final String DEFAULT_TRIP_IMAGE =
            "https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=900&q=80";

    private final TripRepository tripRepository;

    public TripService(TripRepository tripRepository) {
        this.tripRepository = tripRepository;
    }

    @Transactional
    public List<TripResponse> getAllTrips(String ownerEmail) {
        List<TripEntity> list = (ownerEmail != null && !ownerEmail.isBlank())
                ? tripRepository.findByOwnerEmailIgnoreCaseOrderByCreatedAtDesc(ownerEmail.trim().toLowerCase())
                : tripRepository.findAllByOrderByCreatedAtDesc();
        return list.stream()
                .map(this::autoCompleteIfExpired)
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public List<TripResponse> getAllTrips() {
        return getAllTrips(null);
    }

    @Transactional
    public TripResponse getTripById(Long id) {
        TripEntity entity = tripRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + id));
        return toResponse(autoCompleteIfExpired(entity));
    }

    private TripEntity autoCompleteIfExpired(TripEntity entity) {
        if (!"Đã lưu trữ".equals(entity.getStatus())
                && !"Đã hoàn thành".equals(entity.getStatus())
                && entity.getEndDate() != null
                && entity.getEndDate().isBefore(LocalDate.now())) {
            entity.setStatus("Đã hoàn thành");
            return tripRepository.save(entity);
        }
        return entity;
    }

    @Transactional
    public TripResponse createTrip(TripRequest request) {
        validateTripDatesAndBudget(request);

        TripEntity entity = new TripEntity();
        entity.setTitle(request.title().trim());
        entity.setDestination(request.destination().trim());
        if (request.ownerEmail() != null && !request.ownerEmail().isBlank()) {
            entity.setOwnerEmail(request.ownerEmail().trim().toLowerCase());
        }
        entity.setStartDate(request.startDate());
        entity.setEndDate(request.endDate());
        entity.setMemberCount(request.memberCount());
        entity.setTotalBudget(request.totalBudget());
        entity.setStatus(
                request.status() != null && !request.status().isBlank()
                        ? request.status().trim()
                        : "Đang lập kế hoạch"
        );
        entity.setImage(
                request.image() != null && !request.image().isBlank()
                        ? request.image().trim()
                        : DEFAULT_TRIP_IMAGE
        );
        entity.setCenterLng(
                request.centerLng() != null
                        ? request.centerLng()
                        : resolveDefaultLng(request.destination())
        );
        entity.setCenterLat(
                request.centerLat() != null
                        ? request.centerLat()
                        : resolveDefaultLat(request.destination())
        );
        entity.setAccommodationBudget(
                request.accommodationBudget() != null
                        ? request.accommodationBudget()
                        : Math.round(request.totalBudget() * 0.35)
        );
        entity.setFoodBudget(
                request.foodBudget() != null
                        ? request.foodBudget()
                        : Math.round(request.totalBudget() * 0.28)
        );
        entity.setTransportBudget(
                request.transportBudget() != null
                        ? request.transportBudget()
                        : Math.round(request.totalBudget() * 0.22)
        );
        entity.setActivitiesBudget(
                request.activitiesBudget() != null
                        ? request.activitiesBudget()
                        : Math.round(request.totalBudget() * 0.15)
        );
        entity.setPreferences(
                request.preferences() != null ? new ArrayList<>(request.preferences()) : new ArrayList<>()
        );

        TripEntity saved = tripRepository.save(entity);
        return toResponse(saved);
    }

    private void validateTripDatesAndBudget(TripRequest request) {
        LocalDate today = LocalDate.now();
        if (request.startDate().isBefore(today)) {
            throw new IllegalArgumentException("Ngày khởi hành phải từ hôm nay trở đi");
        }
        if (request.endDate().isBefore(request.startDate())) {
            throw new IllegalArgumentException("Ngày kết thúc không được trước ngày khởi hành");
        }
        long durationDays = ChronoUnit.DAYS.between(request.startDate(), request.endDate()) + 1;
        if (durationDays > 60) {
            throw new IllegalArgumentException("Thời lượng chuyến đi tối đa là 60 ngày");
        }

        long accommodation = request.accommodationBudget() != null
                ? request.accommodationBudget()
                : Math.round(request.totalBudget() * 0.35);
        long food = request.foodBudget() != null
                ? request.foodBudget()
                : Math.round(request.totalBudget() * 0.28);
        long transport = request.transportBudget() != null
                ? request.transportBudget()
                : Math.round(request.totalBudget() * 0.22);
        long activities = request.activitiesBudget() != null
                ? request.activitiesBudget()
                : Math.round(request.totalBudget() * 0.15);

        if (accommodation + food + transport + activities > request.totalBudget()) {
            throw new IllegalArgumentException("Tổng phân bổ 4 hạng mục không được vượt quá tổng ngân sách");
        }
    }

    @Transactional
    public TripResponse updateTripStatus(Long id, String status) {
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Trạng thái chuyến đi không được để trống");
        }
        TripEntity entity = tripRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + id));
        entity.setStatus(status.trim());
        return toResponse(tripRepository.save(entity));
    }

    @Transactional
    public TripResponse updateTripBudget(Long id, UpdateBudgetRequest request) {
        TripEntity entity = tripRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + id));

        long total = request.totalBudget();
        entity.setTotalBudget(total);
        entity.setAccommodationBudget(
                request.accommodation() != null ? request.accommodation() : Math.round(total * 0.35)
        );
        entity.setFoodBudget(
                request.food() != null ? request.food() : Math.round(total * 0.28)
        );
        entity.setTransportBudget(
                request.transport() != null ? request.transport() : Math.round(total * 0.22)
        );
        entity.setActivitiesBudget(
                request.activities() != null ? request.activities() : Math.round(total * 0.15)
        );
        return toResponse(tripRepository.save(entity));
    }

    @Transactional
    public TripResponse updateTripPreferences(Long id, List<String> preferences) {
        TripEntity entity = tripRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + id));
        entity.setPreferences(preferences != null ? new ArrayList<>(preferences) : new ArrayList<>());
        return toResponse(tripRepository.save(entity));
    }

    @Transactional
    public TripResponse updateTrip(Long id, TripRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new IllegalArgumentException("Ngày kết thúc không được trước ngày khởi hành");
        }
        TripEntity entity = tripRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + id));

        entity.setTitle(request.title().trim());
        entity.setDestination(request.destination().trim());
        entity.setStartDate(request.startDate());
        entity.setEndDate(request.endDate());
        entity.setMemberCount(request.memberCount());
        entity.setTotalBudget(request.totalBudget());
        if (request.status() != null && !request.status().isBlank()) {
            entity.setStatus(request.status().trim());
        }
        if (request.accommodationBudget() != null) {
            entity.setAccommodationBudget(request.accommodationBudget());
        }
        if (request.foodBudget() != null) {
            entity.setFoodBudget(request.foodBudget());
        }
        if (request.transportBudget() != null) {
            entity.setTransportBudget(request.transportBudget());
        }
        if (request.activitiesBudget() != null) {
            entity.setActivitiesBudget(request.activitiesBudget());
        }
        if (request.preferences() != null) {
            entity.setPreferences(new ArrayList<>(request.preferences()));
        }
        return toResponse(tripRepository.save(entity));
    }

    @Transactional
    public void deleteTrip(Long id) {
        if (!tripRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + id);
        }
        tripRepository.deleteById(id);
    }

    private TripResponse toResponse(TripEntity e) {
        return new TripResponse(
                e.getId(),
                e.getTitle(),
                e.getDestination(),
                e.getStartDate(),
                e.getEndDate(),
                e.getMemberCount(),
                e.getTotalBudget(),
                e.getStatus(),
                e.getImage(),
                e.getCenterLng(),
                e.getCenterLat(),
                new TripResponse.BudgetBreakdownDto(
                        e.getAccommodationBudget(),
                        e.getFoodBudget(),
                        e.getTransportBudget(),
                        e.getActivitiesBudget()
                ),
                new ArrayList<>(e.getPreferences()),
                e.getCreatedAt(),
                e.getUpdatedAt()
        );
    }

    private double resolveDefaultLng(String destination) {
        if (destination == null) return 108.441;
        String d = destination.toLowerCase();
        if (d.contains("phú quốc") || d.contains("phu quoc")) return 103.9840;
        if (d.contains("hội an") || d.contains("hoi an")) return 108.3380;
        if (d.contains("đà nẵng") || d.contains("da nang")) return 108.2022;
        if (d.contains("ninh bình") || d.contains("ninh binh")) return 105.9745;
        if (d.contains("sa pa") || d.contains("sapa")) return 103.8438;
        if (d.contains("nha trang")) return 109.1967;
        if (d.contains("hà nội") || d.contains("ha noi")) return 105.8342;
        if (d.contains("hồ chí minh") || d.contains("ho chi minh") || d.contains("sài gòn") || d.contains("sai gon")) return 106.6297;
        if (d.contains("huế") || d.contains("hue")) return 107.5909;
        if (d.contains("vũng tàu") || d.contains("vung tau")) return 107.0843;
        if (d.contains("hạ long") || d.contains("ha long") || d.contains("quảng ninh")) return 107.0734;
        if (d.contains("quy nhơn") || d.contains("quy nhon")) return 109.2197;
        if (d.contains("cần thơ") || d.contains("can tho")) return 105.7469;
        if (d.contains("phan thiết") || d.contains("mũi né") || d.contains("mui ne")) return 108.2872;
        return 108.4410; // Đà Lạt default
    }

    private double resolveDefaultLat(String destination) {
        if (destination == null) return 11.941;
        String d = destination.toLowerCase();
        if (d.contains("phú quốc") || d.contains("phu quoc")) return 10.2899;
        if (d.contains("hội an") || d.contains("hoi an")) return 15.8801;
        if (d.contains("đà nẵng") || d.contains("da nang")) return 16.0544;
        if (d.contains("ninh bình") || d.contains("ninh binh")) return 20.2506;
        if (d.contains("sa pa") || d.contains("sapa")) return 22.3364;
        if (d.contains("nha trang")) return 12.2388;
        if (d.contains("hà nội") || d.contains("ha noi")) return 21.0278;
        if (d.contains("hồ chí minh") || d.contains("ho chi minh") || d.contains("sài gòn") || d.contains("sai gon")) return 10.8231;
        if (d.contains("huế") || d.contains("hue")) return 16.4637;
        if (d.contains("vũng tàu") || d.contains("vung tau")) return 10.3460;
        if (d.contains("hạ long") || d.contains("ha long") || d.contains("quảng ninh")) return 20.9599;
        if (d.contains("quy nhơn") || d.contains("quy nhon")) return 13.7830;
        if (d.contains("cần thơ") || d.contains("can tho")) return 10.0452;
        if (d.contains("phan thiết") || d.contains("mũi né") || d.contains("mui ne")) return 10.9333;
        return 11.9410; // Đà Lạt default
    }
}
