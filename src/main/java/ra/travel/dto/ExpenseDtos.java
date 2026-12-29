package ra.travel.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class ExpenseDtos {

    public record CreateExpenseRequest(
            @NotBlank(message = "Tên khoản chi không được để trống")
            @Size(min = 2, max = 180, message = "Tên khoản chi phải từ 2 đến 180 ký tự")
            String title,

            @NotNull(message = "Số tiền không được để trống")
            @Min(value = 1, message = "Số tiền phải lớn hơn 0")
            @Max(value = 10000000000L, message = "Số tiền vượt quá giới hạn cho phép")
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

            @Size(max = 500, message = "Ghi chú không được vượt quá 500 ký tự")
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

    public record MemberBalanceDto(
            String memberId,
            long paid,
            long share,
            long net
    ) {}

    public record SettlementSuggestionDto(
            String id,
            String fromMemberId,
            String toMemberId,
            long amount,
            boolean paid
    ) {}

    public record ExpenseSummaryResponse(
            Long tripId,
            long totalExpense,
            long perPersonAverage,
            int memberCount,
            List<MemberBalanceDto> balances,
            List<SettlementSuggestionDto> settlements
    ) {}

    public record MarkSettlementPaidRequest(
            @NotBlank(message = "Người trả không được để trống")
            String fromMemberId,

            @NotBlank(message = "Người nhận không được để trống")
            String toMemberId,

            @NotNull(message = "Số tiền quyết toán không được để trống")
            @Min(value = 1, message = "Số tiền quyết toán phải lớn hơn 0")
            Long amount,

            Boolean paid
    ) {}
}
