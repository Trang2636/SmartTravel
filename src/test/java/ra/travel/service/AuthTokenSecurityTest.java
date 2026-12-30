package ra.travel.service;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import ra.travel.dto.AuthDtos.AuthUserResponse;
import ra.travel.dto.AuthDtos.LoginRequest;
import ra.travel.dto.AuthDtos.RegisterRequest;
import ra.travel.dto.AuthDtos.RegisterResponse;
import ra.travel.dto.AuthDtos.VerifyEmailRequest;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@Transactional
class AuthTokenSecurityTest {

    @Autowired
    private WebApplicationContext wac;

    @Autowired
    private AuthService authService;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(wac).build();
    }

    @Test
    void bearerTokenPreventsHeaderSpoofingAndRejectsTamperedTokens() throws Exception {
        RegisterResponse ownerReg = authService.register(
                new RegisterRequest("Chủ Sở Hữu", "token.owner@example.com", "pass123")
        );
        authService.verifyEmail(new VerifyEmailRequest("token.owner@example.com", ownerReg.debugOtpCode()));

        RegisterResponse attackerReg = authService.register(
                new RegisterRequest("Người Ngoài", "attacker@example.com", "pass123")
        );
        authService.verifyEmail(new VerifyEmailRequest("attacker@example.com", attackerReg.debugOtpCode()));
        AuthUserResponse attackerLogin = authService.login(new LoginRequest("attacker@example.com", "pass123"));

        MvcResult tripRes = mockMvc.perform(post("/api/trips")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Đà Lạt Riêng Tư",
                                  "destination": "Đà Lạt",
                                  "startDate": "2028-08-10",
                                  "endDate": "2028-08-12",
                                  "memberCount": 2,
                                  "totalBudget": 8000000,
                                  "preferences": ["Ẩm thực"],
                                  "ownerEmail": "token.owner@example.com"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long tripId = objectMapper.readTree(tripRes.getResponse().getContentAsString()).path("id").asLong();

        // Tampered Bearer token -> 401 Unauthorized
        mockMvc.perform(put("/api/trips/" + tripId + "/itinerary")
                        .header("Authorization", "Bearer tampered.token.value")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "totalBudget": 8000000, "activities": [] }
                                """))
                .andExpect(status().isUnauthorized());

        // Attacker tries to spoof X-Actor-Email while sending their own valid Bearer token -> 403 Forbidden
        mockMvc.perform(put("/api/trips/" + tripId + "/itinerary")
                        .header("Authorization", "Bearer " + attackerLogin.accessToken())
                        .header("X-Actor-Email", "token.owner@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "totalBudget": 8000000, "activities": [] }
                                """))
                .andExpect(status().isForbidden());

        // Attacker cannot invite members -> 403 Forbidden
        mockMvc.perform(post("/api/trips/" + tripId + "/invitations")
                        .header("Authorization", "Bearer " + attackerLogin.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "inviterEmail": "attacker@example.com",
                                  "emails": ["victim@example.com"]
                                }
                                """))
                .andExpect(status().isForbidden());

        // Owner with valid Bearer token succeeds (200)
        AuthUserResponse ownerLogin = authService.login(new LoginRequest("token.owner@example.com", "pass123"));
        mockMvc.perform(put("/api/trips/" + tripId + "/itinerary")
                        .header("Authorization", "Bearer " + ownerLogin.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "totalBudget": 8000000, "activities": [] }
                                """))
                .andExpect(status().isOk());
    }
}
