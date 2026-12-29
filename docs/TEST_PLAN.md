# Kế hoạch Kiểm thử (Test Plan) — Smart Travel Planner

## 1. Chiến lược kiểm thử theo tầng
1. **Backend Unit & Integration Tests (JUnit 5 + Spring Boot Test + MockMvc + H2 MySQL-mode):**
   - Đã có sẵn và đang chạy qua `.\gradlew.bat test`.
   - Bao phủ: Service logic, Bean Validation (`@Valid`), Security/BCrypt, Access Control (`401`/`403`), Not Found (`404`), Conflict (`409`), Concurrent requests.
2. **Frontend Unit & Component Tests (Đề xuất bổ sung):**
   - Hiện tại `frontend/package.json` chưa có test runner. Đề xuất cài đặt `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` để test toàn bộ validation từng trường của form Đăng ký, Đăng nhập, Quên mật khẩu, Tạo chuyến đi, Thêm khoản chi.
3. **End-to-End Tests (Đề xuất bổ sung):**
   - Sử dụng Playwright kiểm thử luồng người dùng thật trên desktop & mobile viewport (375x812).

## 2. Ma trận 12 nhóm kịch bản bắt buộc cho mỗi chức năng
1. **Happy path:** Dữ liệu hợp lệ -> lưu DB thành công -> hiển thị đúng.
2. **Empty input:** Trường bắt buộc rỗng hoặc chỉ chứa dấu cách `"   "` -> bị chặn ở cả FE & BE (`400`).
3. **Invalid format:** Email sai định dạng (`abc@`, `@gmail.com`), ngày kết thúc < ngày bắt đầu, số âm.
4. **Boundary:** Độ dài tối thiểu/tối đa (`name` 2..120, `password` 6..100, `amount` > 0).
5. **Duplicate:** Đăng ký email đã tồn tại, mời email đã tham gia.
6. **Unauthorized (`401`):** Gọi API yêu cầu đăng nhập khi chưa xác thực.
7. **Forbidden (`403`):** Người ngoài sửa lịch trình, thành viên không phải chủ xóa chuyến đi.
8. **Not found (`404`):** Truy vấn chuyến đi/khoản chi/lời mời không tồn tại.
9. **Network failure:** Backend tắt hoặc mất mạng -> hiển thị thông báo lỗi rõ ràng, KHÔNG giả mạo đăng nhập thành công.
10. **Server failure (`500`):** Hiển thị thông báo thân thiện, không lộ stack trace, giữ nguyên dữ liệu form.
11. **Concurrent requests:** Hai request đăng ký cùng một email đồng thời không tạo bản ghi trùng hoặc lỗi 500.
12. **Regression:** Chạy toàn bộ suite trước khi nghiệm thu bất kỳ task nào.
