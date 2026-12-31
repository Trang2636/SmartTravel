# Báo cáo Kiểm thử Hiện tại (Test Report) — Smart Travel Planner

Ngày chạy gần nhất: 31/12/2026

## 1. Kết quả Backend (`.\gradlew.bat clean test`)
- **Trạng thái:** `BUILD SUCCESSFUL` (17 test suite, **35/35 test case PASS**, 0 failed, 0 skipped).
  - `TravelApplicationTests`: 1/1 PASS
  - `HealthControllerTest`: 1/1 PASS
  - `TripServiceTest`: 4/4 PASS (CRUD chuyến đi, validate ngày, tự động hoàn thành chuyến đi đã qua `endDate`, giữ nguyên trạng thái lưu trữ)
  - `TripAndExpenseValidationTest`: 2/2 PASS (validation khoảng trắng, ngày quá khứ, > 60 ngày, ngân sách >= 100k, phân bổ <= tổng, sở thích bắt buộc, chặn người ngoài `403`, kiểm tra khoản chi `400`)
  - `AuthAndTokenServiceTest`: 3/3 PASS
  - `AuthValidationTest`: 2/2 PASS (BCrypt hashing, giới hạn độ dài, khoảng trắng, định dạng email, trùng email, thông báo đăng nhập an toàn)
  - `AuthTokenSecurityTest`: 1/1 PASS (Bearer HMAC token, chặn token giả `401`, chống giả mạo `X-Actor-Email` `403`, chặn mời thành viên trái phép `403`)
  - `PasswordResetTest`: 2/2 PASS (Quên mật khẩu, đặt lại mật khẩu, token 15 phút dùng 1 lần, không lộ email tồn tại, rate-limit 429)
  - `MailServiceTest`: 2/2 PASS (tên người gửi `Smart Travel Planner`, nội dung email chỉ gồm mã & hạn hiệu lực)
  - `TripBudgetAndPreferencesTest`: 2/2 PASS (lưu ngân sách, sở thích, hồ sơ & ảnh đại diện)
  - `InvitationApiTest`: 1/1 PASS
  - `TripMemberAcceptanceTest`: 2/2 PASS
  - `ExpenseServiceTest`: 2/2 PASS
  - `ExpenseSettlementServiceTest`: 4/4 PASS (chia đều 900k, chia số lẻ 100k/3 bảo toàn tổng 100%, chia tùy chỉnh, đánh dấu đã thanh toán lưu DB & tự reset khi công nợ thay đổi, `403` khi người ngoài thao tác, `404` khi không tồn tại)
  - `AiItineraryServiceTest`: 2/2 PASS
  - `TripAccessControlTest`: 1/1 PASS
  - `ApiIntegrationRegressionTest` (MockMvc HTTP E2E): 3/3 PASS (đăng ký -> OTP -> tạo chuyến đi -> mời thành viên -> chấp nhận -> phân quyền `403` -> ghi chi tiêu -> quyết toán & đánh dấu đã thanh toán -> cập nhật hồ sơ & ảnh đại diện)

## 2. Kết quả Frontend (`npx vitest run --no-file-parallelism` & `npm run build`)
- **Vitest + React Testing Library:** **26/26 PASS** (6 test files: `AuthPage.test.tsx`: 11, `CreateTripPage.test.tsx`: 5, `ExpensesPage.test.tsx`: 5, `SettingsPage.test.tsx`: 2, `MembersPage.test.tsx`: 1, `App.integration.test.tsx`: 2).
- **Build (`tsc -b && vite build`):** **PASS** (0 lỗi TypeScript, đóng gói kèm `maplibre-gl-worker` `.mjs`).
- **Docker Compose Integration:** 3 containers (`smarttravel-mysql`, `smarttravel-backend`, `smarttravel-frontend`) chạy và kết nối qua Nginx `/api/` proxy.
