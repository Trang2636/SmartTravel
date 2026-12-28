package ra.travel.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ra.travel.entity.ExpenseEntity;

public interface ExpenseRepository extends JpaRepository<ExpenseEntity, Long> {
    List<ExpenseEntity> findByTripIdOrderByExpenseDateDescCreatedAtDesc(Long tripId);
}
