package ra.travel.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@Transactional
class ApiIntegrationRegressionTest {

    @Autowired
    private WebApplicationContext wac;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(wac).build();
    }

    @Test
    void healthAndEmptyTripsAndValidationErrors() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")));

        // Empty list for new user email
        mockMvc.perform(get("/api/trips").param("ownerEmail", "brandnew@example.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // Invalid trip (blank title, 0 members) -> 400
        mockMvc.perform(post("/api/trips")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "",
                                  "destination": "Đà Lạt",
                                  "startDate": "2028-05-12",
                                  "endDate": "2028-05-15",
                                  "memberCount": 0,
                                  "totalBudget": 1000000
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());

        // Missing trip -> 404
        mockMvc.perform(get("/api/trips/999999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void resendInvalidatesOldOtpAndEnforcesVerifiedEmail() throws Exception {
        MvcResult reg1 = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Người Dùng Mới",
                                  "email": "otp.regression@example.com",
                                  "password": "password123"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        String oldOtp = objectMapper.readTree(reg1.getResponse().getContentAsString())
                .path("debugOtpCode").asText();

        MvcResult resend = mockMvc.perform(post("/api/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "otp.regression@example.com" }
                                """))
                .andExpect(status().isOk())
                .andReturn();

        String newOtp = objectMapper.readTree(resend.getResponse().getContentAsString())
                .path("debugOtpCode").asText();

        // Old OTP must fail if different from new OTP
        if (!oldOtp.equals(newOtp)) {
            mockMvc.perform(post("/api/auth/verify-email")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    { "email": "otp.regression@example.com", "code": "%s" }
                                    """.formatted(oldOtp)))
                    .andExpect(status().isBadRequest());
        }

        // New OTP succeeds
        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "otp.regression@example.com", "code": "%s" }
                                """.formatted(newOtp)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified", is(true)));
    }

    @Test
    void endToEndTripInviteAccessControlSummaryAndExpenseValidation() throws Exception {
        // 1. Register & verify owner and member
        String ownerOtp = registerAndGetOtp("Chủ Chuyến", "owner.e2e@example.com");
        verifyOtp("owner.e2e@example.com", ownerOtp);

        String memberOtp = registerAndGetOtp("Bạn Đồng Hành", "member.e2e@example.com");
        verifyOtp("member.e2e@example.com", memberOtp);

        // 2. Owner creates trip
        MvcResult createTripRes = mockMvc.perform(post("/api/trips")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Nha Trang 3N2Đ",
                                  "destination": "Nha Trang",
                                  "startDate": "2028-07-10",
                                  "endDate": "2028-07-12",
                                  "memberCount": 2,
                                  "totalBudget": 10000000,
                                  "preferences": ["Ẩm thực"],
                                  "ownerEmail": "owner.e2e@example.com"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        long tripId = objectMapper.readTree(createTripRes.getResponse().getContentAsString())
                .path("id").asLong();

        // 3. Empty itinerary summary returns 0s
        mockMvc.perform(get("/api/trips/" + tripId + "/itinerary/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estimatedItineraryCost", is(0)))
                .andExpect(jsonPath("$.recordedExpenseCost", is(0)))
                .andExpect(jsonPath("$.remainingBudget", is(10000000)));

        // 4. Outsider blocked with 403 when updating itinerary
        mockMvc.perform(put("/api/trips/" + tripId + "/itinerary")
                        .header("X-Actor-Email", "outsider@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "totalBudget": 10000000, "activities": [] }
                                """))
                .andExpect(status().isForbidden());

        // 5. Invite member and accept
        MvcResult inviteRes = mockMvc.perform(post("/api/trips/" + tripId + "/invitations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "inviterEmail": "owner.e2e@example.com",
                                  "emails": ["member.e2e@example.com"]
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode inviteArr = objectMapper.readTree(inviteRes.getResponse().getContentAsString());
        String inviteToken = inviteArr.get(0).path("token").asText();

        mockMvc.perform(post("/api/invitations/" + inviteToken + "/accept")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "actorEmail": "member.e2e@example.com" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("Đã tham gia")));

        // 6. Joined member CAN update itinerary (200), CANNOT delete trip (403)
        mockMvc.perform(put("/api/trips/" + tripId + "/itinerary")
                        .header("X-Actor-Email", "member.e2e@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "totalBudget": 10000000, "activities": [] }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/trips/" + tripId)
                        .header("X-Actor-Email", "member.e2e@example.com"))
                .andExpect(status().isForbidden());

        // 7. Invalid expense (amount = 0) -> 400; valid expense -> 201
        mockMvc.perform(post("/api/trips/" + tripId + "/expenses")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Ăn trưa",
                                  "amount": 0,
                                  "paidById": "m1",
                                  "participantIds": ["m1", "m2"],
                                  "date": "2028-07-10",
                                  "category": "Ăn uống"
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/trips/" + tripId + "/expenses")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Ăn trưa hải sản",
                                  "amount": 600000,
                                  "paidById": "m1",
                                  "participantIds": ["m1", "m2"],
                                  "date": "2028-07-10",
                                  "category": "Ăn uống"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amount", is(600000)));

        // 8. Summarize expenses & mark settlement paid (T16 + T17)
        mockMvc.perform(get("/api/trips/" + tripId + "/expenses/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalExpense", is(600000)))
                .andExpect(jsonPath("$.settlements[0].fromMemberId", is("m2")))
                .andExpect(jsonPath("$.settlements[0].toMemberId", is("m1")))
                .andExpect(jsonPath("$.settlements[0].amount", is(300000)))
                .andExpect(jsonPath("$.settlements[0].paid", is(false)));

        mockMvc.perform(post("/api/trips/" + tripId + "/expenses/settlements/mark-paid")
                        .header("X-Actor-Email", "owner.e2e@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fromMemberId": "m2",
                                  "toMemberId": "m1",
                                  "amount": 300000,
                                  "paid": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.settlements[0].paid", is(true)));

        // Reload summary confirms paid persisted
        mockMvc.perform(get("/api/trips/" + tripId + "/expenses/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.settlements[0].paid", is(true)));

        // 9. Update user profile & avatar and fetch back
        mockMvc.perform(put("/api/users/preferences")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "owner.e2e@example.com",
                                  "name": "Chủ Chuyến Updated",
                                  "phone": "0909111222",
                                  "language": "Tiếng Việt",
                                  "currency": "VND (₫)",
                                  "emailInvites": true,
                                  "itineraryReminders": true,
                                  "expenseUpdates": true,
                                  "defaultPreferences": ["Ẩm thực"],
                                  "avatar": "data:image/jpeg;base64,ZmFrZQ=="
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Chủ Chuyến Updated")));

        mockMvc.perform(get("/api/users/preferences").param("email", "owner.e2e@example.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Chủ Chuyến Updated")))
                .andExpect(jsonPath("$.avatar", is("data:image/jpeg;base64,ZmFrZQ==")));
    }

    private String registerAndGetOtp(String name, String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "%s", "email": "%s", "password": "password123" }
                                """.formatted(name, email)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("debugOtpCode").asText();
    }

    private void verifyOtp(String email, String otp) throws Exception {
        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "%s", "code": "%s" }
                                """.formatted(email, otp)))
                .andExpect(status().isOk());
    }
}
