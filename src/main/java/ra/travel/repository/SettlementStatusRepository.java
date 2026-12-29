package ra.travel.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ra.travel.entity.SettlementStatusEntity;

public interface SettlementStatusRepository extends JpaRepository<SettlementStatusEntity, Long> {
    List<SettlementStatusEntity> findByTripId(Long tripId);
    Optional<SettlementStatusEntity> findByTripIdAndSettlementKey(Long tripId, String settlementKey);
}
