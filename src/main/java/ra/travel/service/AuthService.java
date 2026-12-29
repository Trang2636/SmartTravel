package ra.travel.service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.AuthDtos.AuthUserResponse;
import ra.travel.dto.AuthDtos.ForgotPasswordRequest;
import ra.travel.dto.AuthDtos.ForgotPasswordResponse;
import ra.travel.dto.AuthDtos.LoginRequest;
import ra.travel.dto.AuthDtos.RegisterRequest;
import ra.travel.dto.AuthDtos.RegisterResponse;
import ra.travel.dto.AuthDtos.ResetPasswordRequest;
import ra.travel.dto.AuthDtos.VerifyEmailRequest;
import ra.travel.entity.EmailVerificationTokenEntity;
import ra.travel.entity.PasswordResetTokenEntity;
import ra.travel.entity.UserEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.exception.TooManyRequestsException;
import ra.travel.repository.EmailVerificationTokenRepository;
import ra.travel.repository.PasswordResetTokenRepository;
import ra.travel.repository.UserRepository;

@Service
public class AuthService {

    private static final Duration VERIFICATION_TTL = Duration.ofMinutes(30);
    private static final Duration RESET_TTL = Duration.ofMinutes(15);
    private static final int MAX_RESET_REQUESTS_PER_WINDOW = 3;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final EmailVerificationTokenRepository tokenRepository;
    private final PasswordResetTokenRepository passwordResetRepository;
    private final MailService mailService;
    private final AuthTokenService authTokenService;
    private final PasswordEncoder passwordEncoder;
    private final boolean mailEnabled;

    public AuthService(
            UserRepository userRepository,
            EmailVerificationTokenRepository tokenRepository,
            PasswordResetTokenRepository passwordResetRepository,
            MailService mailService,
            AuthTokenService authTokenService,
            @Value("${app.mail.enabled:false}") boolean mailEnabled) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordResetRepository = passwordResetRepository;
        this.mailService = mailService;
        this.authTokenService = authTokenService;
        this.passwordEncoder = new BCryptPasswordEncoder();
        this.mailEnabled = mailEnabled;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String trimmedName = request.name().trim();
        if (trimmedName.length() < 2 || trimmedName.length() > 120) {
            throw new IllegalArgumentException("Họ và tên phải từ 2 đến 120 ký tự.");
        }
        if (request.password().isBlank()) {
            throw new IllegalArgumentException("Mật khẩu không được chỉ chứa khoảng trắng.");
        }

        String normalizedEmail = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);

        if (user != null && user.isEmailVerified()) {
            throw new IllegalArgumentException("Email này đã được đăng ký và xác minh.");
        }

        if (user == null) {
            user = new UserEntity();
            user.setEmail(normalizedEmail);
        }
        user.setName(trimmedName);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setEmailVerified(false);

        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Email này đã được đăng ký. Vui lòng thử lại hoặc đăng nhập.");
        }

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

        return new AuthUserResponse(
                saved.getId(),
                saved.getName(),
                saved.getEmail(),
                saved.isEmailVerified(),
                authTokenService.issueToken(saved.getEmail())
        );
    }

    @Transactional(readOnly = true)
    public AuthUserResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Email hoặc mật khẩu không chính xác."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Email hoặc mật khẩu không chính xác.");
        }
        if (!user.isEmailVerified()) {
            throw new IllegalArgumentException("Email chưa được xác minh. Vui lòng xác nhận email trước khi sử dụng chức năng này.");
        }

        return new AuthUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.isEmailVerified(),
                authTokenService.issueToken(user.getEmail())
        );
    }

    @Transactional
    public ForgotPasswordResponse forgotPassword(ForgotPasswordRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        Instant windowStart = Instant.now().minus(RESET_TTL);
        long recentRequests = passwordResetRepository.countByEmailIgnoreCaseAndCreatedAtAfter(
                normalizedEmail, windowStart
        );
        if (recentRequests >= MAX_RESET_REQUESTS_PER_WINDOW) {
            throw new TooManyRequestsException(
                    "Bạn đã yêu cầu gửi mã đặt lại mật khẩu quá nhiều lần. Vui lòng thử lại sau 15 phút."
            );
        }

        String genericMessage = "Nếu email tồn tại trong hệ thống, mã đặt lại mật khẩu đã được gửi.";
        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);

        if (user == null) {
            return new ForgotPasswordResponse(genericMessage, RESET_TTL.toMinutes(), null);
        }

        List<PasswordResetTokenEntity> oldTokens =
                passwordResetRepository.findByEmailIgnoreCaseAndUsedFalse(normalizedEmail);
        for (PasswordResetTokenEntity old : oldTokens) {
            old.setUsed(true);
        }
        passwordResetRepository.saveAll(oldTokens);

        String resetCode = String.format("%06d", RANDOM.nextInt(1_000_000));
        String uuidToken = UUID.randomUUID().toString().replace("-", "");

        PasswordResetTokenEntity resetEntity = new PasswordResetTokenEntity();
        resetEntity.setEmail(normalizedEmail);
        resetEntity.setResetCode(resetCode);
        resetEntity.setToken(uuidToken);
        resetEntity.setExpiresAt(Instant.now().plus(RESET_TTL));
        resetEntity.setUsed(false);
        passwordResetRepository.save(resetEntity);

        mailService.sendPasswordResetEmail(normalizedEmail, user.getName(), resetCode, uuidToken);
        return new ForgotPasswordResponse(
                genericMessage,
                RESET_TTL.toMinutes(),
                mailEnabled ? null : resetCode
        );
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (request.newPassword().isBlank()) {
            throw new IllegalArgumentException("Mật khẩu mới không được chỉ chứa khoảng trắng.");
        }
        String normalizedEmail = request.email().trim().toLowerCase();
        PasswordResetTokenEntity resetEntity = passwordResetRepository
                .findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Mã đặt lại mật khẩu không hợp lệ hoặc đã được sử dụng."));

        if (resetEntity.isUsed()) {
            throw new IllegalArgumentException("Mã đặt lại mật khẩu này đã được sử dụng.");
        }
        if (Instant.now().isAfter(resetEntity.getExpiresAt())) {
            throw new IllegalArgumentException("Mã đặt lại mật khẩu đã hết hạn (quá 15 phút). Vui lòng yêu cầu mã mới.");
        }

        String inputCode = request.code().trim();
        if (!resetEntity.getResetCode().equals(inputCode) && !resetEntity.getToken().equals(inputCode)) {
            throw new IllegalArgumentException("Mã đặt lại mật khẩu không đúng.");
        }

        UserEntity user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Mã đặt lại mật khẩu không hợp lệ."));

        resetEntity.setUsed(true);
        passwordResetRepository.save(resetEntity);

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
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
}
