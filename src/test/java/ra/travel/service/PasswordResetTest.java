package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import ra.travel.dto.AuthDtos.ForgotPasswordRequest;
import ra.travel.dto.AuthDtos.ForgotPasswordResponse;
import ra.travel.dto.AuthDtos.LoginRequest;
import ra.travel.dto.AuthDtos.RegisterRequest;
import ra.travel.dto.AuthDtos.RegisterResponse;
import ra.travel.dto.AuthDtos.ResetPasswordRequest;
import ra.travel.dto.AuthDtos.VerifyEmailRequest;
import ra.travel.entity.PasswordResetTokenEntity;
import ra.travel.exception.TooManyRequestsException;
import ra.travel.repository.PasswordResetTokenRepository;

@SpringBootTest
@Transactional
class PasswordResetTest {

    @Autowired
    private WebApplicationContext wac;

    @Autowired
    private AuthService authService;

    @Autowired
    private PasswordResetTokenRepository resetRepo;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(wac).build();
    }

    @Test
    void forgotAndResetPasswordHappyPathSingleUseAndExpiry() {
        RegisterResponse reg = authService.register(
                new RegisterRequest("Nguyễn An", "reset.user@example.com", "oldpass123")
        );
        authService.verifyEmail(new VerifyEmailRequest("reset.user@example.com", reg.debugOtpCode()));

        ForgotPasswordResponse forgot = authService.forgotPassword(
                new ForgotPasswordRequest("reset.user@example.com")
        );
        assertThat(forgot.expiresInMinutes()).isEqualTo(15);
        assertThat(forgot.debugResetCode()).hasSize(6);

        // Non-existent email returns identical generic message without leaking existence
        ForgotPasswordResponse unknown = authService.forgotPassword(
                new ForgotPasswordRequest("unknown.user@example.com")
        );
        assertThat(unknown.message()).isEqualTo(forgot.message());
        assertThat(unknown.debugResetCode()).isNull();

        // Reset password
        authService.resetPassword(
                new ResetPasswordRequest("reset.user@example.com", forgot.debugResetCode(), "newpass123")
        );

        // Old password rejected, new password succeeds
        assertThatThrownBy(() -> authService.login(new LoginRequest("reset.user@example.com", "oldpass123")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(authService.login(new LoginRequest("reset.user@example.com", "newpass123")).email())
                .isEqualTo("reset.user@example.com");

        // Reusing reset code fails (single-use)
        assertThatThrownBy(() -> authService.resetPassword(
                new ResetPasswordRequest("reset.user@example.com", forgot.debugResetCode(), "another123")
        )).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void expiredResetTokenAndRateLimitAreEnforced() throws Exception {
        RegisterResponse reg = authService.register(
                new RegisterRequest("Lê Chi", "ratelimit@example.com", "pass1234")
        );
        authService.verifyEmail(new VerifyEmailRequest("ratelimit@example.com", reg.debugOtpCode()));

        ForgotPasswordResponse first = authService.forgotPassword(new ForgotPasswordRequest("ratelimit@example.com"));
        PasswordResetTokenEntity tokenEntity = resetRepo
                .findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc("ratelimit@example.com")
                .orElseThrow();
        tokenEntity.setExpiresAt(Instant.now().minus(Duration.ofMinutes(1)));
        resetRepo.save(tokenEntity);

        assertThatThrownBy(() -> authService.resetPassword(
                new ResetPasswordRequest("ratelimit@example.com", first.debugResetCode(), "newpass99")
        ))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("hết hạn");

        // 2nd and 3rd request succeed; 4th request within 15 min is rate-limited (429)
        authService.forgotPassword(new ForgotPasswordRequest("ratelimit@example.com"));
        authService.forgotPassword(new ForgotPasswordRequest("ratelimit@example.com"));

        assertThatThrownBy(() -> authService.forgotPassword(new ForgotPasswordRequest("ratelimit@example.com")))
                .isInstanceOf(TooManyRequestsException.class);

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "ratelimit@example.com" }
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").exists());
    }
}
