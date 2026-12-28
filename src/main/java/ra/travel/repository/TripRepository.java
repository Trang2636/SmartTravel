package ra.travel.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ra.travel.entity.TripEntity;

public interface TripRepository extends JpaRepository<TripEntity, Long> {
    List<TripEntity> findAllByOrderByCreatedAtDesc();
    List<TripEntity> findByOwnerEmailIgnoreCaseOrderByCreatedAtDesc(String ownerEmail);
}
