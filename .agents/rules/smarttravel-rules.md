---
trigger: always_on
description: Quy tắc chất lượng, validation, bảo mật và kiểm thử bắt buộc cho Smart Travel Planner
---

# Quy tắc Smart Travel Planner (`.agents/rules`)

Tham chiếu đầy đủ tại [AGENTS.md](../../AGENTS.md). Các quy tắc cốt lõi áp dụng cho mọi lượt làm việc:

1. **Đọc trước khi sửa:** Luôn đọc code liên quan (Frontend, Controller, Service, DTO, Entity) trước khi lập kế hoạch hoặc chỉnh sửa.
2. **Validation 2 lớp đồng bộ:**
   - Frontend: Validate trước khi gọi API, hiển thị lỗi ngay dưới trường nhập liệu, khóa nút submit khi đang gửi (`loading`/`disabled`), không làm mất dữ liệu hợp lệ.
   - Backend: Kiểm tra lại toàn bộ bằng Jakarta Bean Validation (`@NotBlank`, `@Email`, `@Size`, `@Min`, `@Valid`) + kiểm tra nghiệp vụ ở Service + `UNIQUE` constraint ở Database.
3. **Bảo mật & Phân quyền:**
   - Không lưu mật khẩu thuần, không log mật khẩu/token/secret, không commit `.env`.
   - Kiểm tra quyền sở hữu / thành viên ở Backend trước khi đọc/sửa/xóa dữ liệu chuyến đi, lời mời hoặc chi tiêu.
4. **Kiểm thử & Nghiệm thu:**
   - Chạy test thật (`.\gradlew.bat test` và kiểm tra frontend) trước khi kết luận `PASS`.
   - Nếu còn lỗi hoặc thiếu kiểm thử, báo rõ `PARTIAL` / `NEEDS_FIX` / `FAIL` — tuyệt đối không che giấu lỗi.
5. **Báo cáo chuẩn:** Mỗi task phải báo cáo đủ phạm vi, file thay đổi, kết quả kiểm thử (unit, integration, E2E, regression, build), các tình huống đã kiểm tra, lỗi phát hiện, trạng thái nghiệm thu và thông tin GitHub.
