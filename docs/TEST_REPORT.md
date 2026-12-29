# Báo cáo Kiểm thử Hiện tại (Test Report) — Smart Travel Planner

Ngày chạy gần nhất: 29/12/2026

## 1. Kết quả Backend (`.\gradlew.bat clean test`)
- **Trạng thái:** `BUILD SUCCESSFUL` (16 test suite, **32/32 test case PASS**, 0 failed, 0 skipped).
  - `TravelApplicationTests`: 1/1 PASS
  - `HealthControllerTest`: 1/1 PASS
  - `TripServiceTest`: 3/3 PASS
  - `TripAndExpenseValidationTest`: 2/2 PASS (validation khoảng trắng, giới hạn thành viên 1..50, ngân sách >= 0, chặn người ngoài ghi chi tiêu `403`, kiểm tra khoản chi `400`)
  - `AuthAndTokenServiceTest`: 3/3 PASS
  - `AuthValidationTest`: 2/2 PASS (BCrypt hashing, giới hạn độ dài, khoảng trắng, định dạng email, trùng email, thông báo đăng nhập an toàn)
  - `AuthTokenSecurityTest`: 1/1 PASS (Bearer HMAC token, chặn token giả `401`, chống giả mạo `X-Actor-Email` `403`, chặn mời thành viên trái phép `403`)
  - `PasswordResetTest`: 2/2 PASS (Quên mật khẩu, đặt lại mật khẩu, token 15 phút dùng 1 lần, không lộ email tồn tại, rate-limit 429)
  - `TripBudgetAndPreferencesTest`: 2/2 PASS
  - `InvitationApiTest`: 1/1 PASS
  - `TripMemberAcceptanceTest`: 2/2 PASS
  - `ExpenseServiceTest`: 2/2 PASS
  - `ExpenseSettlementServiceTest`: 4/4 PASS (chia đều 900k, chia số lẻ 100k/3 bảo toàn tổng 100%, chia tùy chỉnh, đánh dấu đã thanh toán lưu DB & tự reset khi công nợ thay đổi, `403` khi người ngoài thao tác, `404` khi không tồn tại)
  - `AiItineraryServiceTest`: 2/2 PASS
  - `TripAccessControlTest`: 1/1 PASS
  - `ApiIntegrationRegressionTest` (MockMvc HTTP): 3/3 PASS

## 2. Kết quả Frontend (`npm test` & `npm run build`)
- **Vitest + React Testing Library (`npm test`):** **17/17 PASS** (`AuthPage.test.tsx`: 11 PASS; `CreateTripPage.test.tsx`: 2 PASS; `ExpensesPage.test.tsx`: 4 PASS).
- **Build (`tsc -b && vite build`):** **PASS** (0 lỗi TypeScript, built in `864ms`).
- **E2E tests (Playwright):** Chưa triển khai (sẽ thực hiện ở nhóm kiểm thử tích hợp/E2E tiếp theo).
