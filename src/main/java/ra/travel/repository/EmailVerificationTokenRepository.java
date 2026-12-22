package ra.travel.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ra.travel.entity.EmailVerificationTokenEntity;

public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationTokenEntity, Long> {
    Optional<EmailVerificationTokenEntity> findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(String email);
    Optional<EmailVerificationTokenEntity> findByToken(String token);
    List<EmailVerificationTokenEntity> findByEmailIgnoreCaseAndUsedFalse(String email);
}
