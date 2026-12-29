package ra.travel.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ra.travel.entity.PasswordResetTokenEntity;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetTokenEntity, Long> {
    Optional<PasswordResetTokenEntity> findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(String email);
    List<PasswordResetTokenEntity> findByEmailIgnoreCaseAndUsedFalse(String email);
    long countByEmailIgnoreCaseAndCreatedAtAfter(String email, Instant since);
}
