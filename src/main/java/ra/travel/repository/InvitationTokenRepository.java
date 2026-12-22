package ra.travel.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ra.travel.entity.InvitationTokenEntity;

public interface InvitationTokenRepository extends JpaRepository<InvitationTokenEntity, Long> {
    Optional<InvitationTokenEntity> findByToken(String token);
    List<InvitationTokenEntity> findByTripIdOrderByCreatedAtDesc(Long tripId);
    Optional<InvitationTokenEntity> findTopByTripIdAndInviteeEmailIgnoreCaseOrderByCreatedAtDesc(
            Long tripId, String inviteeEmail);
}
