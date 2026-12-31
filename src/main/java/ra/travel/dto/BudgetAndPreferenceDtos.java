package ra.travel.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public class BudgetAndPreferenceDtos {

    public record UpdateBudgetRequest(
            @NotNull(message = "Tổng ngân sách không được để trống")
            @Min(value = 0, message = "Tổng ngân sách không được âm")
            Long totalBudget,

            @Min(value = 0, message = "Ngân sách lưu trú không được âm")
            Long accommodation,

            @Min(value = 0, message = "Ngân sách ẩm thực không được âm")
            Long food,

            @Min(value = 0, message = "Ngân sách di chuyển không được âm")
            Long transport,

            @Min(value = 0, message = "Ngân sách hoạt động không được âm")
            Long activities
    ) {}

    public record UpdatePreferencesRequest(
            @NotNull(message = "Danh sách sở thích không được để trống")
            List<String> preferences
    ) {}

    public record UserPreferencesDto(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không đúng định dạng")
            String email,
            @Size(max = 120, message = "Họ và tên không được vượt quá 120 ký tự")
            String name,
            @Size(max = 30, message = "Số điện thoại không được vượt quá 30 ký tự")
            String phone,
            String language,
            String currency,
            boolean emailInvites,
            boolean itineraryReminders,
            boolean expenseUpdates,
            List<String> defaultPreferences,
            String avatar
    ) {
        public UserPreferencesDto(
                String email,
                String name,
                String phone,
                String language,
                String currency,
                boolean emailInvites,
                boolean itineraryReminders,
                boolean expenseUpdates,
                List<String> defaultPreferences) {
            this(email, name, phone, language, currency, emailInvites, itineraryReminders, expenseUpdates, defaultPreferences, "");
        }
    }
}
