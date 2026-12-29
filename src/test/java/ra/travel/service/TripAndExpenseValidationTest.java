package ra.travel.service;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@Transactional
class TripAndExpenseValidationTest {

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
    void tripValidationRejectsWhitespaceLongFieldsAndOutOfBoundsMembers() throws Exception {
        // Whitespace title
        mockMvc.perform(post("/api/trips")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "   ",
                                  "destination": "Đà Lạt",
                                  "startDate": "2026-05-12",
                                  "endDate": "2026-05-15",
                                  "memberCount": 3,
                                  "totalBudget": 10000000
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Member count > 50
        mockMvc.perform(post("/api/trips")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Chuyến đi lớn",
                                  "destination": "Đà Lạt",
                                  "startDate": "2026-05-12",
                                  "endDate": "2026-05-15",
                                  "memberCount": 51,
                                  "totalBudget": 10000000
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Negative budget
        mockMvc.perform(post("/api/trips")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Chuyến đi âm",
                                  "destination": "Đà Lạt",
                                  "startDate": "2026-05-12",
                                  "endDate": "2026-05-15",
                                  "memberCount": 2,
                                  "totalBudget": -500000
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void expenseValidationAndAccessControlEnforced() throws Exception {
        MvcResult tripRes = mockMvc.perform(post("/api/trips")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Hội An 3N2Đ",
                                  "destination": "Hội An",
                                  "startDate": "2026-07-01",
                                  "endDate": "2026-07-03",
                                  "memberCount": 2,
                                  "totalBudget": 8000000,
                                  "ownerEmail": "owner@example.com"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        long tripId = objectMapper.readTree(tripRes.getResponse().getContentAsString()).path("id").asLong();

        // Outsider blocked (403)
        mockMvc.perform(post("/api/trips/" + tripId + "/expenses")
                        .header("X-Actor-Email", "stranger@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Ăn sáng",
                                  "amount": 100000,
                                  "paidById": "m1",
                                  "participantIds": ["m1"],
                                  "date": "2026-07-01",
                                  "category": "Ăn uống"
                                }
                                """))
                .andExpect(status().isForbidden());

        // Blank title & negative amount rejected (400)
        mockMvc.perform(post("/api/trips/" + tripId + "/expenses")
                        .header("X-Actor-Email", "owner@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "  ",
                                  "amount": -1000,
                                  "paidById": "m1",
                                  "participantIds": ["m1"],
                                  "date": "2026-07-01",
                                  "category": "Ăn uống"
                                }
                                """))
                .andExpect(status().isBadRequest());
    }
}
