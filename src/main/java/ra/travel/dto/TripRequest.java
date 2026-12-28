package ra.travel.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.List;

public record TripRequest(
        @NotBlank(message = "Tên chuyến đi không được để trống")
        String title,

        @NotBlank(message = "Điểm đến không được để trống")
        String destination,

        @NotNull(message = "Ngày khởi hành không được để trống")
        LocalDate startDate,

        @NotNull(message = "Ngày kết thúc không được để trống")
        LocalDate endDate,

        @NotNull(message = "Số lượng thành viên không được để trống")
        @Min(value = 1, message = "Số lượng thành viên phải lớn hơn hoặc bằng 1")
        Integer memberCount,

        @NotNull(message = "Tổng ngân sách không được để trống")
        @Min(value = 0, message = "Tổng ngân sách không được âm")
        Long totalBudget,

        String status,
        String image,
        Double centerLng,
        Double centerLat,
        Long accommodationBudget,
        Long foodBudget,
        Long transportBudget,
        Long activitiesBudget,
        List<String> preferences,
        String ownerEmail
) {
    public TripRequest(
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
            Long accommodationBudget,
            Long foodBudget,
            Long transportBudget,
            Long activitiesBudget,
            List<String> preferences) {
        this(
                title, destination, startDate, endDate, memberCount, totalBudget,
                status, image, centerLng, centerLat,
                accommodationBudget, foodBudget, transportBudget, activitiesBudget,
                preferences, null
        );
    }
}
