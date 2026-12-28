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
}
