# Smart Travel Planner — Quy tắc phát triển dự án (AGENTS.md)

Tài liệu này định nghĩa tiêu chuẩn chất lượng bắt buộc cho mọi phiên làm việc trên repository **Smart Travel Planner** (`https://github.com/Trang2636/SmartTravel`).

## 1. Quy tắc phát triển chung
- **Kiến trúc hiện tại:** Frontend React + TypeScript + Vite + Tailwind CSS + MapLibre GL JS (`frontend/`); Backend Java 17 + Spring Boot 4.2 + Spring Data JPA + MySQL 8 (`src/`).
- **Bảo toàn giao diện & chức năng:** Không tự ý thiết kế lại UI, đổi màu sắc/bố cục/font chữ đã hoàn thiện, hoặc xóa chức năng đang hoạt động.
- **Không dùng dữ liệu giả thay thế nghiệp vụ thật:** Mọi tính năng chính phải kết nối Backend + Database thật; chế độ demo (khi chưa đăng nhập) phải tách biệt rõ ràng với dữ liệu người dùng thật.
- **Không tự ý đổi công nghệ, database hoặc thêm dịch vụ trả phí** khi chưa có sự đồng ý của chủ dự án.

## 2. Quy tắc Validation (Frontend & Backend đồng bộ)
- Mọi input người dùng đều phải được kiểm tra ở **cả Frontend và Backend** với cùng bộ quy tắc (không để Frontend cho qua nhưng Backend từ chối hoặc ngược lại).
- **Frontend:**
  - Không chỉ dựa vào HTML `required`.
  - Trim khoảng trắng đầu/cuối; từ chối chuỗi chỉ chứa khoảng trắng.
  - Kiểm tra định dạng, độ dài min/max, giá trị min/max và quan hệ giữa các trường.
  - Hiển thị lỗi **ngay tại từng trường tương ứng** (không chỉ dùng `alert()` hoặc toast chung), giữ lại dữ liệu hợp lệ khi có lỗi.
  - Có trạng thái loading, disabled chống bấm submit nhiều lần, thông báo thành công/lỗi rõ ràng.
- **Backend:**
  - Là nơi kiểm tra cuối cùng và có quyền từ chối mọi dữ liệu không hợp lệ (`@NotBlank`, `@Email`, `@Size`, `@Min`, `@Positive`, `@Valid` và custom validator).
  - Dữ liệu không hợp lệ tuyệt đối không được lưu vào database.
  - Xử lý lỗi tập trung qua `GlobalExceptionHandler` với HTTP status chuẩn (`400`, `401`, `403`, `404`, `409`), không lộ stack trace.
- **Database:**
  - Có ràng buộc duy nhất (`UNIQUE` cho email) và transaction để xử lý request đồng thời.

## 3. Quy tắc Bảo mật & Xử lý dữ liệu
- Không commit `.env`, API key, mật khẩu, token hoặc secret lên GitHub.
- Mật khẩu phải được hash an toàn (BCrypt hoặc tương đương có salt), có độ dài tối thiểu 6 ký tự và giới hạn tối đa hợp lý; không lưu mật khẩu thuần và không ghi mật khẩu/token vào log.
- Mọi thao tác đọc/ghi tài nguyên riêng tư phải kiểm tra quyền sở hữu hoặc quyền thành viên ở Backend trước khi xử lý.
- Dữ liệu AI trả về phải được validate cấu trúc và phân biệt rõ **chi phí ước tính** với **chi phí thực tế**.

## 4. Quy tắc Kiểm thử & Nghiệm thu bắt buộc
- Mọi chức năng mới hoặc sửa đổi phải có test tương ứng (Happy path, dữ liệu rỗng, sai định dạng, giá trị biên, trùng lặp, phân quyền 401/403, không tìm thấy 404, lỗi mạng/server, hồi quy).
- Không được báo `PASS` nếu chưa thực sự chạy `.\gradlew.bat test` và build/test frontend.
- Không được xóa assertion, vô hiệu hóa test hoặc giảm tiêu chuẩn kiểm thử để ép kết quả `PASS`.
- Chỉ commit và push lên `https://github.com/Trang2636/SmartTravel` (`main`) sau khi kiểm thử đạt.
