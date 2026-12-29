package ra.travel.dto;

import java.time.LocalDate;
import java.util.List;

public class ItineraryDtos {

    public record GenerateItineraryRequest(
            String destination,
            LocalDate startDate,
            LocalDate endDate,
            Long totalBudget,
            Integer memberCount,
            List<String> preferences
    ) {}

    public record ActivityDto(
            Long id,
            Long tripId,
            int day,
            String time,
            String title,
            String description,
            long cost,
            String travelDuration,
            String category,
            double lng,
            double lat,
            String address,
            int sortOrder
    ) {}

    public record GenerateItineraryResponse(
            Long tripId,
            String source,
            List<ActivityDto> activities
    ) {}

    public record AiEditRequest(
            @jakarta.validation.constraints.NotBlank(message = "Yêu cầu chỉnh sửa không được để trống")
            String instruction
    ) {}

    public record AiEditProposalResponse(
            String explanation,
            String previewTitle,
            long budgetDelta,
            long proposedTotalBudget,
            List<ActivityDto> proposedActivities,
            String source
    ) {}

    public record SaveItineraryRequest(
            Long totalBudget,
            List<ActivityDto> activities
    ) {}

    public record ItinerarySummaryResponse(
            Long tripId,
            long totalBudget,
            long estimatedItineraryCost,
            long recordedExpenseCost,
            long remainingBudget,
            java.util.Map<Integer, Long> costByDay,
            java.util.Map<String, Long> costByCategory
    ) {}
}
