# Smart Travel Planner — Tài liệu rà soát MVP & Kết nối Frontend/Backend (T01–T02)

## 1. Phạm vi MVP & 10 Chức năng cốt lõi (T01)
1. Quản lý thông tin chuyến đi (tạo, xem, chỉnh sửa, lưu trữ, xóa).
2. Thiết lập ngân sách (VND, phân bổ theo danh mục, ngân sách/người).
3. Cá nhân hóa sở thích du lịch.
4. Tạo lịch trình tự động bằng AI API thực tế.
5. Chỉnh sửa lịch trình bằng ngôn ngữ tự nhiên & cân đối ngân sách.
6. Hiển thị lịch trình trên bản đồ (MapLibre GL JS + OpenFreeMap, không giả định geocoding/routing có sẵn).
7. Ước tính và tổng hợp chi phí.
8. Lưu và xem lại lịch trình.
9. Mời thành viên tham gia qua email (token hết hạn sau 7 ngày, đúng email đã xác minh).
10. Quản lý chi tiêu chung & quyết toán công nợ thủ công (không tích hợp cổng thanh toán/chuyển khoản).

### Quy tắc xác thực & Email
- Đăng ký bằng email, gửi mã/token xác minh hết hạn sau **30 phút** và chỉ dùng **1 lần**.
- Chỉ email đã xác minh mới được sử dụng các chức năng yêu cầu xác thực.

## 2. Kiểm tra cấu trúc source code hiện tại (T02)
- **Frontend (`frontend/`)**: React + TypeScript + Vite + Tailwind CSS + MapLibre GL JS.
  - Các màn hình đã hoàn thiện: `AuthPage`, `DashboardPage`, `CreateTripPage`, `ItineraryPage` (+ `ItineraryMap`), `MembersPage`, `ExpensesPage`, `SavedTripsPage`, `FavoritesPage`, `SettingsPage`.
- **Backend (`src/main/java/ra/travel/`)**: Spring Boot 4.2.0, Java 17, Gradle (`build.gradle`).
  - Hiện tại chỉ có `TravelApplication.java` và `TravelApplicationTests.java`.
- **GitHub Repository**: `https://github.com/Trang2636/SmartTravel` (branch `main`, commit gốc `b2ffbb5`).

## 3. Phương án kết nối Frontend / Backend
- Backend cung cấp REST API chuẩn dưới tiền tố `/api/**` (Spring Web + Spring Data JPA + Validation + JavaMail).
- Frontend kết nối qua `fetch` API service layer (`frontend/src/services/api.ts`), cấu hình Vite dev proxy `/api` -> `http://localhost:8080` trong quá trình phát triển.
- Toàn bộ cấu hình nhạy cảm (DB credentials, SMTP password, AI API key, JWT secret) quản lý qua biến môi trường (`.env` không commit lên Git).
