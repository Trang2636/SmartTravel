package ra.travel.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.entity.TripEntity;
import ra.travel.entity.TripMemberEntity;
import ra.travel.exception.AccessDeniedException;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.TripMemberRepository;
import ra.travel.repository.TripRepository;

@Service
public class TripAccessService {

    private final TripRepository tripRepository;
    private final TripMemberRepository memberRepository;

    public TripAccessService(TripRepository tripRepository, TripMemberRepository memberRepository) {
        this.tripRepository = tripRepository;
        this.memberRepository = memberRepository;
    }

    @Transactional(readOnly = true)
    public void assertCanEditTrip(Long tripId, String actorEmail) {
        TripEntity trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId));

        if (actorEmail == null || actorEmail.isBlank()) {
            return;
        }
        String normalized = actorEmail.trim().toLowerCase();

        if (trip.getOwnerEmail() != null && trip.getOwnerEmail().equalsIgnoreCase(normalized)) {
            return;
        }

        boolean isJoinedMember = memberRepository
                .findByTripIdAndEmailIgnoreCase(tripId, normalized)
                .map(TripMemberEntity::getStatus)
                .map("Đã tham gia"::equals)
                .orElse(false);

        if (!isJoinedMember) {
            throw new AccessDeniedException(
                    "Bạn không có quyền chỉnh sửa chuyến đi này. Chỉ chủ chuyến đi hoặc thành viên đã tham gia mới được phép."
            );
        }
    }

    @Transactional(readOnly = true)
    public void assertIsOwner(Long tripId, String actorEmail) {
        TripEntity trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId));

        if (actorEmail == null || actorEmail.isBlank() || trip.getOwnerEmail() == null) {
            return;
        }
        if (!trip.getOwnerEmail().equalsIgnoreCase(actorEmail.trim())) {
            throw new AccessDeniedException("Chỉ chủ chuyến đi mới có quyền thực hiện thao tác này.");
        }
    }
}
