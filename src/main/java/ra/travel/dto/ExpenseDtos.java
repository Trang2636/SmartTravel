package ra.travel.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class ExpenseDtos {

    public record CreateExpenseRequest(
            @NotBlank(message = "Tên khoản chi không được để trống")
            String title,

            @NotNull(message = "Số tiền không được để trống")
            @Min(value = 1, message = "Số tiền phải lớn hơn 0")
            Long amount,

            @NotBlank(message = "Người thanh toán không được để trống")
            String paidById,

            @NotEmpty(message = "Phải chọn ít nhất một thành viên cùng chia")
            List<String> participantIds,

            Map<String, Long> customShares,

            @NotNull(message = "Ngày chi không được để trống")
            LocalDate date,

            @NotBlank(message = "Danh mục không được để trống")
            String category,

            String note
    ) {}

    public record ExpenseResponse(
            Long id,
            Long tripId,
            String title,
            Long amount,
            String paidById,
            List<String> participantIds,
            Map<String, Long> customShares,
            LocalDate date,
            String category,
            String note,
            Instant createdAt
    ) {}
}
