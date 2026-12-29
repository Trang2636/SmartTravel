# Báo cáo Audit Toàn Bộ Dự Án Smart Travel Planner

Ngày kiểm tra: 29/12/2026  
Repository: `https://github.com/Trang2636/SmartTravel` (branch `main`, commit `9bea4a1`)

## 1. Bảng đánh giá 20 nhóm chức năng

| # | Chức năng | Frontend | Backend | Database | Validation | Test | Trạng thái |
|---|---|---|---|---|---|---|---|
| 1 | Đăng ký | `AuthPage.tsx` (có OTP 6 ô) | `AuthController` + `AuthService` | `users` (`email` unique) | Thiếu inline error, thiếu max-length/min-length họ tên, thiếu chống double-submit, còn fallback giả khi mất mạng | BE: có (`AuthAndTokenServiceTest`, `ApiIntegrationRegressionTest`); FE: chưa có | `PARTIAL` |
| 2 | Đăng nhập | `AuthPage.tsx` | `AuthController` + `AuthService` | `users` | Có password hardcoded sẵn (`12345678`), fallback đăng nhập giả khi offline, nút Google giả, thiếu inline error & loading | BE: có; FE: chưa có | `PARTIAL` |
| 3 | Xác minh email | `AuthPage.tsx` (OTP 6 số) | `AuthService` (30 phút, 1 lần) | `email_verification_tokens` | Có kiểm tra hết hạn/dùng 1 lần ở BE; SMTP thật phụ thuộc `.env` (`MAIL_ENABLED`) | BE: có; E2E SMTP thật: chưa | `PARTIAL` |
| 4 | Quên mật khẩu | `AuthPage.tsx` (yêu cầu mã + đặt lại mật khẩu) | `AuthController` (`/forgot-password`, `/reset-password`) | `password_reset_tokens` | Hết hạn 15 phút, dùng 1 lần, rate-limit 3 lần/15p (`429`), không lộ email tồn tại, BCrypt | BE `PasswordResetTest`: 2/2 PASS; FE `AuthPage.test.tsx`: PASS | `PASS` |
| 5 | Quản lý chuyến đi | `CreateTripPage`, `SavedTripsPage`, `App.tsx` | `TripController`, `TripService` | `trips` | FE thiếu inline error & check ngày `endDate >= startDate`; BE thiếu `@Size(max)` & `@Max` | BE: có; FE: chưa có | `PARTIAL` |
| 6 | Ngân sách | `CreateTripPage`, `ItineraryPage` | `TripController` (`/budget`) | `trips` | BE có `@Min(0)`, FE chưa chặn nhập âm/rỗng đầy đủ ở modal | BE: có; FE: chưa có | `PARTIAL` |
| 7 | Sở thích du lịch | `CreateTripPage`, `SettingsPage` | `TripController` (`/preferences`), `UserPreferenceController` | `trip_preferences`, `user_default_preferences` | `UserPreferenceController` kiểm tra email thủ công, chưa dùng `@Valid` DTO | BE: có; FE: chưa có | `PARTIAL` |
| 8 | Tạo lịch trình bằng AI | `CreateTripPage`, `App.tsx` | `ItineraryController`, `AiItineraryService` | `itinerary_activities` | Có fallback khi lỗi AI; key hiện tại trong `.env` là key `AQ...` trả HTTP 404 từ Gemini | BE fallback: có; Gemini thật: `BLOCKED` (cần `AIza...` key) | `PARTIAL` |
| 9 | Chỉnh sửa lịch trình bằng ngôn ngữ tự nhiên | `ItineraryPage.tsx` | `AiItineraryService` (`/ai-edit`, `PUT`) | `itinerary_activities` | Có `@NotBlank` ở BE; FE chưa hiển thị inline error khi rỗng | BE: có; FE: chưa có | `PARTIAL` |
| 10 | Bản đồ MapLibre và OpenFreeMap | `ItineraryMap.tsx` | Không dùng API ngoài | Lưu `lng`/`lat` | Không giả định routing/geocoding; chưa có test render/WebGL fallback | Build: PASS; Unit/E2E: chưa | `PARTIAL` |
| 11 | Quản lý thành viên | `MembersPage.tsx` | `InvitationPublicController` (`/members`) | `trip_members` | `MembersPage` chưa đồng bộ `fetchTripMembersApi` khi mở trang | BE: có; FE: chưa đồng bộ | `PARTIAL` |
| 12 | Mời thành viên qua email | `MembersPage.tsx`, modal `App.tsx` | `InvitationController`, `InvitationTokenService` | `invitation_tokens` | BE có email regex + 7 ngày + chặn email khác; `InvitationController` chưa gọi `assertIsOwner` | BE: có; FE: chưa có | `PARTIAL` |
| 13 | Quản lý khoản chi | `ExpensesPage.tsx` | `ExpenseController`, `ExpenseService` | `expenses`, `expense_participants`, `expense_custom_shares` | BE chưa kiểm tra `paidById`/người chia có thuộc thành viên chuyến đi không; FE thiếu inline error & loading | BE: có; FE: chưa có | `PARTIAL` |
| 14 | Chia chi phí | `ExpensesPage.tsx`, `format.ts` | `ExpenseSettlementService` (`/expenses/summary`) | `expenses`, `expense_custom_shares` | Thống nhất chia nguyên bảo toàn tổng + phân bổ phần dư trên cả BE & FE | BE `ExpenseSettlementServiceTest` (3/3 PASS); FE `ExpensesPage.test.tsx` (3/3 PASS) | `PASS` |
| 15 | Quyết toán & đánh dấu đã thanh toán | `ExpensesPage.tsx` (dialog xác nhận) | `ExpenseController` (`/settlements/mark-paid`) | `settlement_statuses` | Lưu trạng thái thanh toán thủ công vào DB; tự reset nếu số tiền công nợ thay đổi; kiểm tra quyền `403` | BE `ExpenseSettlementServiceTest` (4/4 PASS); FE `ExpensesPage.test.tsx` (4/4 PASS) | `PASS` |
| 16 | Phân quyền người dùng | `api.ts` gửi `Bearer` token + `X-Actor-Email` | `AuthTokenService` + `TripAccessService` | `trips.ownerEmail`, `trip_members` | Token ký HMAC-SHA256 chống giả mạo header; kiểm tra quyền ở Trip, Itinerary, Expense, Invitation | BE `TripAccessControlTest` & `AuthTokenSecurityTest`: PASS | `PASS` |
| 17 | Bảo mật API | Không lưu password vào localStorage | `AuthService` dùng BCrypt + `AuthTokenService` HMAC-SHA256 | `users.email` unique | Chặn token giả `401`, chặn truy cập trái phép `403`, rate-limit quên mật khẩu `429` | BE `AuthTokenSecurityTest`: PASS | `PASS` |
| 18 | Validation | Chỉ dùng toast + HTML `required` | Jakarta Bean Validation + `GlobalExceptionHandler` | `nullable`, `unique` | Chưa đồng bộ inline error FE & giới hạn max/min BE (xem `VALIDATION_AUDIT.md`) | BE: có một phần; FE: chưa có | `PARTIAL` |
| 19 | Responsive UI | Sidebar, Drawer Tablet, Bottom Nav Mobile | — | — | Đã thiết kế responsive Tailwind | Chưa test E2E trên viewport mobile | `PARTIAL` |
| 20 | Trạng thái Loading / Empty / Error / Success | Có Toast + Empty state | JSON lỗi chuẩn | — | Một số form thiếu trạng thái `isSubmitting` disabled chống bấm liên tục | Chưa có FE test | `PARTIAL` |
