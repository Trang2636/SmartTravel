package ra.travel.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record TripResponse(
        Long id,
        String title,
        String destination,
        LocalDate startDate,
        LocalDate endDate,
        Integer memberCount,
        Long totalBudget,
        String status,
        String image,
        Double centerLng,
        Double centerLat,
        BudgetBreakdownDto budgetBreakdown,
        List<String> preferences,
        Instant createdAt,
        Instant updatedAt
) {
    public record BudgetBreakdownDto(
            Long accommodation,
            Long food,
            Long transport,
            Long activities
    ) {}
}
