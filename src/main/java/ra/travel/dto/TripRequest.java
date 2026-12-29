package ra.travel.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public record TripRequest(
        @NotBlank(message = "Tên chuyến đi không được để trống")
        @Size(min = 2, max = 180, message = "Tên chuyến đi phải từ 2 đến 180 ký tự")
        String title,

        @NotBlank(message = "Điểm đến không được để trống")
        @Size(min = 2, max = 180, message = "Điểm đến phải từ 2 đến 180 ký tự")
        String destination,

        @NotNull(message = "Ngày khởi hành không được để trống")
        LocalDate startDate,

        @NotNull(message = "Ngày kết thúc không được để trống")
        LocalDate endDate,

        @NotNull(message = "Số lượng thành viên không được để trống")
        @Min(value = 1, message = "Số lượng thành viên phải từ 1 đến 50")
        @Max(value = 50, message = "Số lượng thành viên tối đa là 50")
        Integer memberCount,

        @NotNull(message = "Tổng ngân sách không được để trống")
        @Min(value = 0, message = "Tổng ngân sách không được âm")
        @Max(value = 100000000000L, message = "Tổng ngân sách vượt quá giới hạn cho phép")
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
