package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import ra.travel.dto.ExpenseDtos.CreateExpenseRequest;
import ra.travel.dto.ExpenseDtos.ExpenseSummaryResponse;
import ra.travel.dto.ExpenseDtos.MemberBalanceDto;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;
import ra.travel.exception.ResourceNotFoundException;

@SpringBootTest
@Transactional
class ExpenseSettlementServiceTest {

    @Autowired
    private TripService tripService;

    @Autowired
    private ExpenseService expenseService;

    @Autowired
    private ExpenseSettlementService settlementService;

    @Autowired
    private WebApplicationContext wac;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(wac).build();
    }

    @Test
    void calculatesExactEqualSplitAndGreedySettlementsFor900kScenario() throws Exception {
        TripResponse trip = tripService.createTrip(new TripRequest(
                "Đà Nẵng 3N2Đ",
                "Đà Nẵng",
                LocalDate.of(2028, 8, 10),
                LocalDate.of(2028, 8, 12),
                3,
                12000000L,
                null, null, null, null, null, null, null, null,
                List.of("Ẩm thực")
        ));

        expenseService.createExpense(trip.id(), new CreateExpenseRequest(
                "Khách sạn biển",
                900000L,
                "an",
                List.of("an", "binh", "chi"),
                null,
                LocalDate.of(2028, 8, 10),
                "Khách sạn",
                null
        ));

        ExpenseSummaryResponse summary = settlementService.summarizeTripExpenses(trip.id());
        assertThat(summary.totalExpense()).isEqualTo(900000L);
        assertThat(summary.perPersonAverage()).isEqualTo(300000L);
        assertThat(summary.balances()).hasSize(3);
        assertThat(summary.settlements()).hasSize(2);
        assertThat(summary.settlements()).allSatisfy(s -> {
            assertThat(s.toMemberId()).isEqualTo("an");
            assertThat(s.amount()).isEqualTo(300000L);
            assertThat(s.paid()).isFalse();
        });

        mockMvc.perform(get("/api/trips/" + trip.id() + "/expenses/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalExpense").value(900000))
                .andExpect(jsonPath("$.settlements.length()").value(2));
    }

    @Test
    void preservesExactSumWhenSplittingOddAmountAndSupportsCustomShares() {
        TripResponse trip = tripService.createTrip(new TripRequest(
                "Huế 2N1Đ",
                "Huế",
                LocalDate.of(2028, 9, 1),
                LocalDate.of(2028, 9, 2),
                3,
                6000000L,
                null, null, null, null, null, null, null, null,
                List.of("Văn hóa và lịch sử")
        ));

        // 100,000 / 3 -> 33,334 + 33,333 + 33,333 = 100,000 (no lost 1 VND)
        expenseService.createExpense(trip.id(), new CreateExpenseRequest(
                "Cà phê muối",
                100000L,
                "m1",
                List.of("m1", "m2", "m3"),
                null,
                LocalDate.of(2028, 9, 1),
                "Ăn uống",
                null
        ));

        // Custom shares: m2 paid 500,000 for m1=100,000, m2=200,000, m3=200,000
        expenseService.createExpense(trip.id(), new CreateExpenseRequest(
                "Bún bò & đặc sản",
                500000L,
                "m2",
                List.of("m1", "m2", "m3"),
                Map.of("m1", 100000L, "m2", 200000L, "m3", 200000L),
                LocalDate.of(2028, 9, 1),
                "Ăn uống",
                null
        ));

        ExpenseSummaryResponse summary = settlementService.summarizeTripExpenses(trip.id());
        assertThat(summary.totalExpense()).isEqualTo(600000L);

        long totalShares = summary.balances().stream().mapToLong(MemberBalanceDto::share).sum();
        long totalNet = summary.balances().stream().mapToLong(MemberBalanceDto::net).sum();
        assertThat(totalShares).isEqualTo(600000L);
        assertThat(totalNet).isZero();

        // m1: paid 100k, share 133,334 => net -33,334
        // m2: paid 500k, share 233,333 => net +266,667
        // m3: paid 0,    share 233,333 => net -233,333
        assertThat(summary.settlements()).hasSize(2);
        long settledTotal = summary.settlements().stream().mapToLong(s -> s.amount()).sum();
        assertThat(settledTotal).isEqualTo(266667L);
    }

    @Test
    void returnsEmptySummaryWhenNoExpensesAndRejectsMissingTrip() {
        TripResponse trip = tripService.createTrip(new TripRequest(
                "Nha Trang",
                "Nha Trang",
                LocalDate.of(2028, 10, 1),
                LocalDate.of(2028, 10, 3),
                2,
                5000000L,
                null, null, null, null, null, null, null, null,
                List.of("Nghỉ dưỡng")
        ));

        ExpenseSummaryResponse empty = settlementService.summarizeTripExpenses(trip.id());
        assertThat(empty.totalExpense()).isZero();
        assertThat(empty.settlements()).isEmpty();

        assertThatThrownBy(() -> settlementService.summarizeTripExpenses(999999L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void markSettlementPaidPersistsInDbAndResetsWhenAmountChanges() throws Exception {
        TripResponse trip = tripService.createTrip(new TripRequest(
                "Sa Pa 3N2Đ",
                "Sa Pa",
                LocalDate.of(2028, 11, 1),
                LocalDate.of(2028, 11, 3),
                3,
                9000000L,
                null, null, null, null, null, null, null, null,
                List.of("Thiên nhiên"),
                "owner@example.com"
        ));

        expenseService.createExpense(trip.id(), new CreateExpenseRequest(
                "Homestay",
                900000L,
                "an",
                List.of("an", "binh", "chi"),
                null,
                LocalDate.of(2028, 11, 1),
                "Khách sạn",
                null
        ));

        // Outsider blocked (403)
        mockMvc.perform(post("/api/trips/" + trip.id() + "/expenses/settlements/mark-paid")
                        .header("X-Actor-Email", "stranger@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fromMemberId": "binh",
                                  "toMemberId": "an",
                                  "amount": 300000,
                                  "paid": true
                                }
                                """))
                .andExpect(status().isForbidden());

        // Owner marks binh -> an as paid (200)
        mockMvc.perform(post("/api/trips/" + trip.id() + "/expenses/settlements/mark-paid")
                        .header("X-Actor-Email", "owner@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fromMemberId": "binh",
                                  "toMemberId": "an",
                                  "amount": 300000,
                                  "paid": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.settlements[?(@.fromMemberId=='binh')].paid").value(true));

        // Reload summary still shows paid=true for binh -> an, false for chi -> an
        ExpenseSummaryResponse reloaded = settlementService.summarizeTripExpenses(trip.id());
        assertThat(reloaded.settlements())
                .anyMatch(s -> s.fromMemberId().equals("binh") && s.paid())
                .anyMatch(s -> s.fromMemberId().equals("chi") && !s.paid());

        // Adding another expense changes binh's owed amount from 300k to 400k, so paid resets to false
        expenseService.createExpense(trip.id(), new CreateExpenseRequest(
                "Thuê xe",
                300000L,
                "an",
                List.of("an", "binh", "chi"),
                null,
                LocalDate.of(2028, 11, 2),
                "Di chuyển",
                null
        ));
        ExpenseSummaryResponse afterNewExpense = settlementService.summarizeTripExpenses(trip.id());
        assertThat(afterNewExpense.settlements())
                .anyMatch(s -> s.fromMemberId().equals("binh") && s.amount() == 400000L && !s.paid());
    }
}
