package ra.travel.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ra.travel.entity.ItineraryActivityEntity;

public interface ItineraryActivityRepository extends JpaRepository<ItineraryActivityEntity, Long> {
    List<ItineraryActivityEntity> findByTripIdOrderByDayNumberAscSortOrderAsc(Long tripId);
    void deleteByTripId(Long tripId);
}
