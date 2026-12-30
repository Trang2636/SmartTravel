package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.controller.UserPreferenceController;
import ra.travel.dto.BudgetAndPreferenceDtos.UpdateBudgetRequest;
import ra.travel.dto.BudgetAndPreferenceDtos.UserPreferencesDto;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;

@SpringBootTest
@Transactional
class TripBudgetAndPreferencesTest {

    @Autowired
    private TripService tripService;

    @Autowired
    private UserPreferenceController userPreferenceController;

    @Test
    void updateTripBudgetAndPreferencesPersists() {
        TripResponse created = tripService.createTrip(
                new TripRequest(
                        "Đà Lạt 3N2Đ",
                        "Đà Lạt",
                        LocalDate.of(2026, 6, 1),
                        LocalDate.of(2026, 6, 3),
                        3,
                        12000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Ẩm thực")
                )
        );

        TripResponse budgetUpdated = tripService.updateTripBudget(
                created.id(),
                new UpdateBudgetRequest(9000000L, 3000000L, 2500000L, 2000000L, 1500000L)
        );
        assertThat(budgetUpdated.totalBudget()).isEqualTo(9000000L);
        assertThat(budgetUpdated.budgetBreakdown().accommodation()).isEqualTo(3000000L);
        assertThat(budgetUpdated.budgetBreakdown().food()).isEqualTo(2500000L);

        TripResponse prefsUpdated = tripService.updateTripPreferences(
                created.id(),
                List.of("Thiên nhiên", "Nghỉ dưỡng", "Ẩm thực")
        );
        assertThat(prefsUpdated.preferences()).containsExactly("Thiên nhiên", "Nghỉ dưỡng", "Ẩm thực");
    }

    @Test
    void saveAndFetchUserPreferences() {
        UserPreferencesDto saved = userPreferenceController.updatePreferences(
                new UserPreferencesDto(
                        "pref.user@example.com",
                        "Lê Chi",
                        "0988777666",
                        "Tiếng Việt",
                        "VND (₫)",
                        true,
                        false,
                        true,
                        List.of("Ẩm thực", "Mua sắm"),
                        "data:image/jpeg;base64,ZmFrZQ=="
                )
        );

        assertThat(saved.name()).isEqualTo("Lê Chi");
        assertThat(saved.itineraryReminders()).isFalse();
        assertThat(saved.avatar()).isEqualTo("data:image/jpeg;base64,ZmFrZQ==");
        assertThat(saved.defaultPreferences()).containsExactly("Ẩm thực", "Mua sắm");

        UserPreferencesDto fetched = userPreferenceController.getPreferences("pref.user@example.com");
        assertThat(fetched.phone()).isEqualTo("0988777666");
        assertThat(fetched.avatar()).isEqualTo("data:image/jpeg;base64,ZmFrZQ==");
        assertThat(fetched.defaultPreferences()).containsExactly("Ẩm thực", "Mua sắm");
    }
}
