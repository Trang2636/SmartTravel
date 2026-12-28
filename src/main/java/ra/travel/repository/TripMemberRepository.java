package ra.travel.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ra.travel.entity.TripMemberEntity;

public interface TripMemberRepository extends JpaRepository<TripMemberEntity, Long> {
    List<TripMemberEntity> findByTripIdOrderByJoinedAtAsc(Long tripId);
    Optional<TripMemberEntity> findByTripIdAndEmailIgnoreCase(Long tripId, String email);
}
