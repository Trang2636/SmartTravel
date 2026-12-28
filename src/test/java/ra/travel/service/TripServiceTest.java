package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;
import ra.travel.exception.ResourceNotFoundException;

@SpringBootTest
@Transactional
class TripServiceTest {

    @Autowired
    private TripService tripService;

    @Test
    void createAndFetchTripSuccessfully() {
        TripRequest request = new TripRequest(
                "Khám phá Đà Lạt mùa hè",
                "Đà Lạt, Lâm Đồng",
                LocalDate.of(2026, 5, 12),
                LocalDate.of(2026, 5, 15),
                3,
                15000000L,
                null,
                null,
                null,
                null,
                5000000L,
                4000000L,
                3500000L,
                2500000L,
                List.of("Thiên nhiên", "Ẩm thực")
        );

        TripResponse created = tripService.createTrip(request);
        assertThat(created.id()).isNotNull();
        assertThat(created.title()).isEqualTo("Khám phá Đà Lạt mùa hè");
        assertThat(created.status()).isEqualTo("Đang lập kế hoạch");
        assertThat(created.preferences()).containsExactly("Thiên nhiên", "Ẩm thực");
        assertThat(created.centerLng()).isEqualTo(108.4410);
        assertThat(created.centerLat()).isEqualTo(11.9410);

        TripResponse fetched = tripService.getTripById(created.id());
        assertThat(fetched.destination()).isEqualTo("Đà Lạt, Lâm Đồng");
        assertThat(tripService.getAllTrips()).extracting(TripResponse::id).contains(created.id());
    }

    @Test
    void createTripRejectsInvalidDateRange() {
        TripRequest invalid = new TripRequest(
                "Chuyến đi lỗi ngày",
                "Hội An",
                LocalDate.of(2026, 6, 15),
                LocalDate.of(2026, 6, 10),
                2,
                8000000L,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                List.of()
        );

        assertThatThrownBy(() -> tripService.createTrip(invalid))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Ngày kết thúc");
    }

    @Test
    void updateStatusAndDeleteTrip() {
        TripRequest request = new TripRequest(
                "Phú Quốc 3N2Đ",
                "Phú Quốc",
                LocalDate.of(2026, 7, 1),
                LocalDate.of(2026, 7, 3),
                4,
                20000000L,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                List.of("Nghỉ dưỡng")
        );

        TripResponse created = tripService.createTrip(request);
        TripResponse updated = tripService.updateTrip(
                created.id(),
                new TripRequest(
                        "Phú Quốc 4N3Đ (Cập nhật)",
                        "Phú Quốc, Kiên Giang",
                        LocalDate.of(2026, 7, 1),
                        LocalDate.of(2026, 7, 4),
                        5,
                        25000000L,
                        "Sắp diễn ra",
                        null,
                        null,
                        null,
                        null,
                        null,
                        null,
                        null,
                        List.of("Nghỉ dưỡng", "Ẩm thực")
                )
        );
        assertThat(updated.title()).isEqualTo("Phú Quốc 4N3Đ (Cập nhật)");
        assertThat(updated.memberCount()).isEqualTo(5);
        assertThat(updated.totalBudget()).isEqualTo(25000000L);

        TripResponse archived = tripService.updateTripStatus(created.id(), "Đã lưu trữ");
        assertThat(archived.status()).isEqualTo("Đã lưu trữ");

        tripService.deleteTrip(created.id());
        assertThatThrownBy(() -> tripService.getTripById(created.id()))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
