package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.ItineraryDtos.ActivityDto;
import ra.travel.dto.ItineraryDtos.AiEditProposalResponse;
import ra.travel.dto.ItineraryDtos.GenerateItineraryRequest;
import ra.travel.dto.ItineraryDtos.GenerateItineraryResponse;
import ra.travel.dto.ItineraryDtos.ItinerarySummaryResponse;
import ra.travel.dto.ItineraryDtos.SaveItineraryRequest;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;

@SpringBootTest
@Transactional
class AiItineraryServiceTest {

    @Autowired
    private TripService tripService;

    @Autowired
    private AiItineraryService aiItineraryService;

    @Test
    void generateAndPersistItineraryForTrip() {
        TripResponse trip = tripService.createTrip(
                new TripRequest(
                        "Đà Lạt 3N2Đ",
                        "Đà Lạt, Lâm Đồng",
                        LocalDate.of(2028, 5, 12),
                        LocalDate.of(2028, 5, 14),
                        3,
                        12000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Thiên nhiên", "Ẩm thực")
                )
        );

        GenerateItineraryResponse res = aiItineraryService.generateItinerary(
                trip.id(),
                new GenerateItineraryRequest(
                        "Đà Lạt, Lâm Đồng",
                        LocalDate.of(2028, 5, 12),
                        LocalDate.of(2028, 5, 14),
                        12000000L,
                        3,
                        List.of("Thiên nhiên", "Ẩm thực")
                )
        );

        assertThat(res.tripId()).isEqualTo(trip.id());
        assertThat(res.activities()).isNotEmpty();
        assertThat(aiItineraryService.getItinerary(trip.id())).hasSize(res.activities().size());
    }

    @Test
    void proposeNaturalLanguageEditAndApplyBudgetBalance() {
        TripResponse trip = tripService.createTrip(
                new TripRequest(
                        "Đà Lạt 2N1Đ",
                        "Đà Lạt",
                        LocalDate.of(2028, 6, 10),
                        LocalDate.of(2028, 6, 11),
                        2,
                        10000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Ẩm thực")
                )
        );
        aiItineraryService.generateItinerary(trip.id(), null);

        AiEditProposalResponse proposal = aiItineraryService.proposeNaturalLanguageEdit(
                trip.id(),
                "Giảm ngân sách chuyến đi xuống còn 5 triệu đồng."
        );
        assertThat(proposal.proposedTotalBudget()).isEqualTo(5000000L);
        assertThat(proposal.proposedActivities()).isNotEmpty();

        List<ActivityDto> saved = aiItineraryService.replaceItinerary(
                trip.id(),
                new SaveItineraryRequest(proposal.proposedTotalBudget(), proposal.proposedActivities())
        );
        assertThat(saved).hasSize(proposal.proposedActivities().size());
        assertThat(tripService.getTripById(trip.id()).totalBudget()).isEqualTo(5000000L);

        ItinerarySummaryResponse summary = aiItineraryService.getItinerarySummary(trip.id());
        assertThat(summary.totalBudget()).isEqualTo(5000000L);
        assertThat(summary.estimatedItineraryCost()).isGreaterThan(0L);
        assertThat(summary.costByDay()).isNotEmpty();
        assertThat(summary.costByCategory()).isNotEmpty();
    }
}
