# Báo cáo Kiểm thử Hiện tại (Test Report) — Smart Travel Planner

Ngày chạy gần nhất: 29/12/2026

## 1. Kết quả Backend (`.\gradlew.bat clean test`)
- **Trạng thái:** `BUILD SUCCESSFUL` (13 test suite, **25/25 test case PASS**, 0 failed, 0 skipped).
  - `TravelApplicationTests`: 1/1 PASS
  - `HealthControllerTest`: 1/1 PASS
  - `TripServiceTest`: 3/3 PASS
  - `AuthAndTokenServiceTest`: 3/3 PASS
  - `AuthValidationTest`: 2/2 PASS (BCrypt hashing, giới hạn độ dài, khoảng trắng, định dạng email, trùng email, thông báo đăng nhập an toàn)
  - `PasswordResetTest`: 2/2 PASS (Quên mật khẩu, đặt lại mật khẩu, token 15 phút dùng 1 lần, không lộ email tồn tại, rate-limit 429)
  - `TripBudgetAndPreferencesTest`: 2/2 PASS
  - `InvitationApiTest`: 1/1 PASS
  - `TripMemberAcceptanceTest`: 2/2 PASS
  - `ExpenseServiceTest`: 2/2 PASS
  - `AiItineraryServiceTest`: 2/2 PASS
  - `TripAccessControlTest`: 1/1 PASS
  - `ApiIntegrationRegressionTest` (MockMvc HTTP): 3/3 PASS

## 2. Kết quả Frontend (`npm test` & `npm run build`)
- **Vitest + React Testing Library (`npm test`):** **11/11 PASS** (`src/pages/__tests__/AuthPage.test.tsx` — 5 case Đăng nhập + 5 nhóm case Đăng ký/OTP/Chống double-submit/Lỗi mạng & server + 1 luồng Quên & Đặt lại mật khẩu).
- **Build (`tsc -b && vite build`):** **PASS** (0 lỗi TypeScript, built in `683ms`).
- **E2E tests (Playwright):** Chưa triển khai (sẽ thực hiện ở nhóm kiểm thử tích hợp/E2E tiếp theo).
