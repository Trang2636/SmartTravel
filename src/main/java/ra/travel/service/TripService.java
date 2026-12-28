package ra.travel.service;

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

    @Transactional(readOnly = true)
    public List<TripResponse> getAllTrips(String ownerEmail) {
        List<TripEntity> list = (ownerEmail != null && !ownerEmail.isBlank())
                ? tripRepository.findByOwnerEmailIgnoreCaseOrderByCreatedAtDesc(ownerEmail.trim().toLowerCase())
                : tripRepository.findAllByOrderByCreatedAtDesc();
        return list.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TripResponse> getAllTrips() {
        return getAllTrips(null);
    }

    @Transactional(readOnly = true)
    public TripResponse getTripById(Long id) {
        TripEntity entity = tripRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + id));
        return toResponse(entity);
    }

    @Transactional
    public TripResponse createTrip(TripRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new IllegalArgumentException("Ngày kết thúc không được trước ngày khởi hành");
        }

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
        entity.setCenterLng(request.centerLng() != null ? request.centerLng() : 108.441);
        entity.setCenterLat(request.centerLat() != null ? request.centerLat() : 11.941);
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
}
