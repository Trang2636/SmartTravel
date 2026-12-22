package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.AuthDtos.AuthUserResponse;
import ra.travel.dto.AuthDtos.LoginRequest;
import ra.travel.dto.AuthDtos.RegisterRequest;
import ra.travel.dto.AuthDtos.RegisterResponse;
import ra.travel.dto.AuthDtos.VerifyEmailRequest;
import ra.travel.entity.EmailVerificationTokenEntity;
import ra.travel.entity.InvitationTokenEntity;
import ra.travel.repository.EmailVerificationTokenRepository;
import ra.travel.repository.InvitationTokenRepository;

@SpringBootTest
@Transactional
class AuthAndTokenServiceTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private InvitationTokenService invitationTokenService;

    @Autowired
    private EmailVerificationTokenRepository verificationRepo;

    @Autowired
    private InvitationTokenRepository invitationRepo;

    @Test
    void registerVerifySingleUseAndLoginFlow() {
        RegisterResponse reg = authService.register(
                new RegisterRequest("Nguyễn An", "an.verify@example.com", "secret123")
        );
        assertThat(reg.expiresInMinutes()).isEqualTo(30);
        assertThat(reg.debugOtpCode()).hasSize(6);

        // Unverified user cannot log in
        assertThatThrownBy(() -> authService.login(new LoginRequest("an.verify@example.com", "secret123")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("xác minh");

        // Verify once succeeds
        AuthUserResponse verified = authService.verifyEmail(
                new VerifyEmailRequest("an.verify@example.com", reg.debugOtpCode())
        );
        assertThat(verified.emailVerified()).isTrue();

        // Reusing the same OTP fails
        assertThatThrownBy(() -> authService.verifyEmail(
                new VerifyEmailRequest("an.verify@example.com", reg.debugOtpCode())
        )).isInstanceOf(IllegalArgumentException.class);

        // Login succeeds after verification
        AuthUserResponse loggedIn = authService.login(new LoginRequest("an.verify@example.com", "secret123"));
        assertThat(loggedIn.email()).isEqualTo("an.verify@example.com");
    }

    @Test
    void expiredVerificationTokenIsRejected() {
        RegisterResponse reg = authService.register(
                new RegisterRequest("Trần Bình", "binh.exp@example.com", "secret123")
        );

        EmailVerificationTokenEntity token = verificationRepo
                .findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc("binh.exp@example.com")
                .orElseThrow();
        token.setExpiresAt(Instant.now().minus(Duration.ofMinutes(1)));
        verificationRepo.save(token);

        assertThatThrownBy(() -> authService.verifyEmail(
                new VerifyEmailRequest("binh.exp@example.com", reg.debugOtpCode())
        ))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("hết hạn");
    }

    @Test
    void invitationTokenEnforcesEmailMatchExpiryAndRevoke() {
        InvitationTokenEntity inv = invitationTokenService.createInvitationToken(
                10L, "owner@example.com", "friend@example.com"
        );
        assertThat(inv.getStatus()).isEqualTo("PENDING");
        assertThat(inv.getExpiresAt()).isAfter(Instant.now().plus(Duration.ofDays(6)));

        // Wrong email rejected
        assertThatThrownBy(() -> invitationTokenService.validateForAcceptance(
                inv.getToken(), "other@example.com", true
        )).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("không khớp");

        // Unverified email rejected
        assertThatThrownBy(() -> invitationTokenService.validateForAcceptance(
                inv.getToken(), "friend@example.com", false
        )).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("xác minh");

        // Valid match succeeds
        InvitationTokenEntity valid = invitationTokenService.validateForAcceptance(
                inv.getToken(), "friend@example.com", true
        );
        assertThat(valid.getId()).isEqualTo(inv.getId());

        // Revoked invitation rejected
        invitationTokenService.revokeToken(inv.getToken());
        assertThatThrownBy(() -> invitationTokenService.validateForAcceptance(
                inv.getToken(), "friend@example.com", true
        )).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("thu hồi");

        // Expired invitation rejected
        InvitationTokenEntity expInv = invitationTokenService.createInvitationToken(
                11L, "owner@example.com", "late@example.com"
        );
        expInv.setExpiresAt(Instant.now().minus(Duration.ofMinutes(5)));
        invitationRepo.save(expInv);
        assertThatThrownBy(() -> invitationTokenService.validateForAcceptance(
                expInv.getToken(), "late@example.com", true
        )).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("hết hạn");
    }
}
