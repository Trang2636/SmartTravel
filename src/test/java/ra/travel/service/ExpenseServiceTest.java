package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.ExpenseDtos.CreateExpenseRequest;
import ra.travel.dto.ExpenseDtos.ExpenseResponse;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;

@SpringBootTest
@Transactional
class ExpenseServiceTest {

    @Autowired
    private TripService tripService;

    @Autowired
    private ExpenseService expenseService;

    @Test
    void createListAndDeleteEqualAndCustomExpenses() {
        TripResponse trip = tripService.createTrip(
                new TripRequest(
                        "Đà Lạt 4N3Đ",
                        "Đà Lạt",
                        LocalDate.of(2028, 5, 12),
                        LocalDate.of(2028, 5, 15),
                        3,
                        15000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Ẩm thực")
                )
        );

        ExpenseResponse equalExp = expenseService.createExpense(
                trip.id(),
                new CreateExpenseRequest(
                        "Đặt phòng Homestay",
                        900000L,
                        "m1",
                        List.of("m1", "m2", "m3"),
                        null,
                        LocalDate.of(2028, 5, 12),
                        "Khách sạn",
                        "Đặt cọc 3 người"
                )
        );
        assertThat(equalExp.id()).isNotNull();
        assertThat(equalExp.participantIds()).containsExactly("m1", "m2", "m3");

        ExpenseResponse customExp = expenseService.createExpense(
                trip.id(),
                new CreateExpenseRequest(
                        "Ăn trưa đặc sản",
                        600000L,
                        "m2",
                        List.of("m1", "m2", "m3"),
                        Map.of("m1", 250000L, "m2", 200000L, "m3", 150000L),
                        LocalDate.of(2028, 5, 13),
                        "Ăn uống",
                        null
                )
        );
        assertThat(customExp.customShares()).containsEntry("m1", 250000L);

        assertThat(expenseService.listExpenses(trip.id())).hasSize(2);

        expenseService.deleteExpense(trip.id(), equalExp.id());
        assertThat(expenseService.listExpenses(trip.id())).hasSize(1);
    }

    @Test
    void rejectCustomSharesWhenSumDoesNotMatchAmount() {
        TripResponse trip = tripService.createTrip(
                new TripRequest(
                        "Phú Quốc",
                        "Phú Quốc",
                        LocalDate.of(2028, 6, 1),
                        LocalDate.of(2028, 6, 3),
                        2,
                        10000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Nghỉ dưỡng")
                )
        );

        assertThatThrownBy(() -> expenseService.createExpense(
                trip.id(),
                new CreateExpenseRequest(
                        "Thuê xe máy",
                        300000L,
                        "m1",
                        List.of("m1", "m2"),
                        Map.of("m1", 100000L, "m2", 100000L),
                        LocalDate.of(2028, 6, 1),
                        "Di chuyển",
                        null
                )
        )).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Tổng số tiền chia tùy chỉnh");
    }
}
