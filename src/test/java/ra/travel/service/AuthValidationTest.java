package ra.travel.service;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import ra.travel.dto.AuthDtos.RegisterRequest;
import ra.travel.dto.AuthDtos.RegisterResponse;
import ra.travel.dto.AuthDtos.VerifyEmailRequest;
import ra.travel.entity.UserEntity;
import ra.travel.repository.UserRepository;

@SpringBootTest
@Transactional
class AuthValidationTest {

    @Autowired
    private WebApplicationContext wac;

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(wac).build();
    }

    @Test
    void registerRejectsBlankWhitespaceShortAndLongFields() throws Exception {
        // All blank
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "", "email": "", "password": "" }
                                """))
                .andExpect(status().isBadRequest());

        // Whitespace-only name
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "   ", "email": "valid@example.com", "password": "password123" }
                                """))
                .andExpect(status().isBadRequest());

        // Invalid email & missing domain
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Nguyễn An", "email": "invalid@", "password": "password123" }
                                """))
                .andExpect(status().isBadRequest());

        // 1-char and 5-char password
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Nguyễn An", "email": "short1@example.com", "password": "a" }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Nguyễn An", "email": "short5@example.com", "password": "12345" }
                                """))
                .andExpect(status().isBadRequest());

        // Password > 100 chars
        String tooLongPassword = "a".repeat(101);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Nguyễn An", "email": "longpw@example.com", "password": "%s" }
                                """.formatted(tooLongPassword)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registerHashesWithBcryptAccepts6CharPasswordAndBlocksDuplicateVerifiedEmail() throws Exception {
        RegisterResponse reg = authService.register(
                new RegisterRequest("  Nguyễn An  ", "  BCrypt.User@Example.COM ", "123456")
        );
        UserEntity stored = userRepository.findByEmailIgnoreCase("bcrypt.user@example.com").orElseThrow();
        Assertions.assertThat(stored.getName()).isEqualTo("Nguyễn An");
        Assertions.assertThat(stored.getPasswordHash()).startsWith("$2");

        authService.verifyEmail(new VerifyEmailRequest("bcrypt.user@example.com", reg.debugOtpCode()));

        // Duplicate verified email rejected
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Nguyễn An", "email": "bcrypt.user@example.com", "password": "password123" }
                                """))
                .andExpect(status().isBadRequest());

        // Login wrong password & non-existent email return same generic message
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "bcrypt.user@example.com", "password": "wrongpassword" }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", startsWith("Email hoặc mật khẩu không chính xác")));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "nonexistent@example.com", "password": "password123" }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", startsWith("Email hoặc mật khẩu không chính xác")));
    }
}
