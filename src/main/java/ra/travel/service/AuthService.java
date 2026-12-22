package ra.travel.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.AuthDtos.AuthUserResponse;
import ra.travel.dto.AuthDtos.LoginRequest;
import ra.travel.dto.AuthDtos.RegisterRequest;
import ra.travel.dto.AuthDtos.RegisterResponse;
import ra.travel.dto.AuthDtos.VerifyEmailRequest;
import ra.travel.entity.EmailVerificationTokenEntity;
import ra.travel.entity.UserEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.EmailVerificationTokenRepository;
import ra.travel.repository.UserRepository;

@Service
public class AuthService {

    private static final Duration VERIFICATION_TTL = Duration.ofMinutes(30);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final EmailVerificationTokenRepository tokenRepository;
    private final MailService mailService;
    private final boolean mailEnabled;

    public AuthService(
            UserRepository userRepository,
            EmailVerificationTokenRepository tokenRepository,
            MailService mailService,
            @Value("${app.mail.enabled:false}") boolean mailEnabled) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.mailService = mailService;
        this.mailEnabled = mailEnabled;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);

        if (user != null && user.isEmailVerified()) {
            throw new IllegalArgumentException("Email này đã được đăng ký và xác minh.");
        }

        if (user == null) {
            user = new UserEntity();
            user.setEmail(normalizedEmail);
        }
        user.setName(request.name().trim());
        user.setPasswordHash(hashPassword(request.password()));
        user.setEmailVerified(false);
        userRepository.save(user);

        EmailVerificationTokenEntity verification = issueVerificationToken(user);
        return new RegisterResponse(
                "Đã gửi mã xác nhận qua email. Mã có hiệu lực trong 30 phút.",
                normalizedEmail,
                VERIFICATION_TTL.toMinutes(),
                mailEnabled ? null : verification.getOtpCode()
        );
    }

    @Transactional
    public RegisterResponse resendVerification(String email) {
        String normalizedEmail = email.trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với email: " + normalizedEmail));

        if (user.isEmailVerified()) {
            throw new IllegalArgumentException("Email này đã được xác minh trước đó.");
        }

        EmailVerificationTokenEntity verification = issueVerificationToken(user);
        return new RegisterResponse(
                "Đã gửi lại mã xác nhận qua email. Mã có hiệu lực trong 30 phút.",
                normalizedEmail,
                VERIFICATION_TTL.toMinutes(),
                mailEnabled ? null : verification.getOtpCode()
        );
    }

    @Transactional
    public AuthUserResponse verifyEmail(VerifyEmailRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        EmailVerificationTokenEntity tokenEntity = tokenRepository
                .findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy mã xác nhận hợp lệ hoặc mã đã được sử dụng."));

        if (tokenEntity.isUsed()) {
            throw new IllegalArgumentException("Mã xác nhận này đã được sử dụng.");
        }
        if (Instant.now().isAfter(tokenEntity.getExpiresAt())) {
            throw new IllegalArgumentException("Mã xác nhận đã hết hạn (quá 30 phút). Vui lòng gửi lại mã mới.");
        }

        String inputCode = request.code().trim();
        if (!tokenEntity.getOtpCode().equals(inputCode) && !tokenEntity.getToken().equals(inputCode)) {
            throw new IllegalArgumentException("Mã xác nhận không đúng.");
        }

        tokenEntity.setUsed(true);
        tokenRepository.save(tokenEntity);

        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản."));
        user.setEmailVerified(true);
        UserEntity saved = userRepository.save(user);

        return new AuthUserResponse(saved.getId(), saved.getName(), saved.getEmail(), saved.isEmailVerified());
    }

    @Transactional(readOnly = true)
    public AuthUserResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Email hoặc mật khẩu không chính xác."));

        if (!verifyPassword(request.password(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Email hoặc mật khẩu không chính xác.");
        }
        if (!user.isEmailVerified()) {
            throw new IllegalArgumentException("Email chưa được xác minh. Vui lòng xác nhận email trước khi sử dụng chức năng này.");
        }

        return new AuthUserResponse(user.getId(), user.getName(), user.getEmail(), user.isEmailVerified());
    }

    private EmailVerificationTokenEntity issueVerificationToken(UserEntity user) {
        List<EmailVerificationTokenEntity> activeTokens =
                tokenRepository.findByEmailIgnoreCaseAndUsedFalse(user.getEmail());
        for (EmailVerificationTokenEntity old : activeTokens) {
            old.setUsed(true);
        }
        tokenRepository.saveAll(activeTokens);

        String otp = String.format("%06d", RANDOM.nextInt(1_000_000));
        String uuidToken = UUID.randomUUID().toString().replace("-", "");

        EmailVerificationTokenEntity entity = new EmailVerificationTokenEntity();
        entity.setEmail(user.getEmail());
        entity.setOtpCode(otp);
        entity.setToken(uuidToken);
        entity.setExpiresAt(Instant.now().plus(VERIFICATION_TTL));
        entity.setUsed(false);

        EmailVerificationTokenEntity saved = tokenRepository.save(entity);
        mailService.sendVerificationEmail(user.getEmail(), user.getName(), otp, uuidToken);
        return saved;
    }

    private String hashPassword(String rawPassword) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        String saltB64 = Base64.getEncoder().encodeToString(salt);
        String digest = sha256(saltB64 + ":" + rawPassword);
        return saltB64 + "$" + digest;
    }

    private boolean verifyPassword(String rawPassword, String storedHash) {
        if (storedHash == null || !storedHash.contains("$")) {
            return false;
        }
        String[] parts = storedHash.split("\\$", 2);
        String expected = sha256(parts[0] + ":" + rawPassword);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                parts[1].getBytes(StandardCharsets.UTF_8)
        );
    }

    private String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
