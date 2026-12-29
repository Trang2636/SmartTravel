# Báo cáo Audit Validation Chi Tiết — Smart Travel Planner

Ngày kiểm tra: 29/12/2026

## 1. Kiểm tra chi tiết Form Đăng ký & Đăng nhập (Ưu tiên số 1)

### 1.1. Form Đăng ký (`frontend/src/pages/AuthPage.tsx`, `AuthDtos.java`, `AuthService.java`)
| Vị trí | Lỗi / Thiếu sót phát hiện | Mức độ |
|---|---|---|
| `AuthPage.tsx` (dòng 48, 122–141, 417–505) | Không có state lỗi theo từng trường (`fieldErrors`), chỉ dùng toast chung + HTML `required`; không hiển thị lỗi ngay dưới ô Họ tên / Email / Mật khẩu / Xác nhận mật khẩu / Điều khoản. | **P0** |
| `AuthPage.tsx` (dòng 122–141) | Chưa kiểm tra định dạng email bằng regex ở frontend, chưa kiểm tra độ dài tối thiểu/tối đa họ tên (`2–120`) và mật khẩu tối đa (`6–100`). | **P0** |
| `AuthPage.tsx` (dòng 77–91, 169–191) | Khi backend mất kết nối (`Failed to fetch`), `sendOtpToEmail` và `handleVerifyOtpSubmit` tự chuyển sang chế độ giả lập OTP và cho đăng ký thành công giả. | **P0** |
| `AuthPage.tsx` (dòng 488) | Nút submit không có trạng thái `isSubmitting` / `disabled` khi đang gọi API -> người dùng có thể bấm gửi liên tục nhiều lần. | **P1** |
| `AuthDtos.java` (dòng 9–21) | `RegisterRequest`: `name` thiếu `@Size(min = 2, max = 120)`; `email` thiếu `@Size(max = 180)`; `password` thiếu `max = 100`. | **P0** |
| `AuthService.java` (dòng 55–76, 165–191) | Sử dụng `SHA-256 + salt` tự viết thay vì **BCrypt** (`BCryptPasswordEncoder`). Chưa bắt `DataIntegrityViolationException` khi 2 request đăng ký trùng email chạy đồng thời. | **P0 / P1** |

### 1.2. Form Đăng nhập (`frontend/src/pages/AuthPage.tsx`, `AuthService.java`)
| Vị trí | Lỗi / Thiếu sót phát hiện | Mức độ |
|---|---|---|
| `AuthPage.tsx` (dòng 41–42) | Khởi tạo sẵn `loginEmail = 'nguyen.an@example.com'` và `loginPassword = '12345678'` (hardcoded credentials trong code UI). | **P0** |
| `AuthPage.tsx` (dòng 104–119) | Khi backend lỗi mạng (`Failed to fetch`), `handleLoginSubmit` **vẫn cho đăng nhập thành công** ở chế độ local mà không xác thực mật khẩu. | **P0** |
| `AuthPage.tsx` (dòng 391–401) | Nút **"Tiếp tục với tài khoản Google"** cho đăng nhập thẳng vào `nguyen.an@example.com` mà không qua xác thực Google OAuth thật. | **P0** |
| `AuthPage.tsx` (dòng 331–336) | Nút **"Quên mật khẩu?"** chỉ hiện toast giả, chưa có form và API đặt lại mật khẩu thật (token 1 lần + hết hạn). | **P0** |
| `AuthPage.tsx` (dòng 94–120) | Thiếu kiểm tra định dạng email ở frontend, thiếu lỗi ngay tại từng trường và thiếu `isSubmitting` disabled chống bấm liên tục. | **P1** |

---

## 2. Đánh giá Validation các module còn lại

### 2.1. Tạo & Chỉnh sửa chuyến đi (`CreateTripPage.tsx`, `TripRequest.java`)
- `CreateTripPage.tsx` (dòng 143): Nếu `title` rỗng, tự động gán `Chuyến đi ${destination}` thay vì báo lỗi bắt buộc; chưa kiểm tra `endDate >= startDate`, `destination` rỗng hoặc toàn khoảng trắng, `totalBudget < 0`, và chưa hiển thị lỗi theo từng trường.
- `TripRequest.java`: Thiếu `@Size(max = 180)` cho `title`, `destination`; thiếu `@Max(50)` cho `memberCount` và `@Max` hợp lý cho `totalBudget`.

### 2.2. Quản lý chi tiêu & Chia tiền (`ExpensesPage.tsx`, `ExpenseService.java`)
- `ExpensesPage.tsx` (dòng 89–133): Thiếu lỗi theo trường, thiếu `isSubmitting` disabled; `expAmount` chưa có giới hạn tối đa.
- `ExpenseService.java` (dòng 42–73): Chưa kiểm tra `paidById` và `participantIds` có thuộc danh sách thành viên của chuyến đi đó hay không; chưa có `tripAccessService.assertCanEditTrip` trên `ExpenseController`.

### 2.3. Mời thành viên (`MembersPage.tsx`, `InvitationController.java`)
- `InvitationController.java`: Chưa kiểm tra quyền chủ chuyến đi (`assertIsOwner`) trước khi gửi/thu hồi/gửi lại lời mời.
- `MembersPage.tsx`: Chưa tải danh sách thành viên & lời mời thực tế từ `/api/trips/{id}/members` và `/api/trips/{id}/invitations`.

### 2.4. Tùy chọn người dùng (`UserPreferenceController.java`)
- `UserPreferenceController.java` (dòng 43): Chưa dùng `@Valid` và Jakarta annotations trên `UserPreferencesDto`.

---

## 3. Kế hoạch sửa lỗi theo thứ tự ưu tiên (P0 -> P1 -> P2 -> P3)

### Nhóm P0 — Nghiêm trọng (Sửa trước tiên)
1. **P0-1 (Auth Security & Validation):** Xóa hardcoded credentials & nút Google giả ở `AuthPage.tsx`; chặn đăng nhập/đăng ký giả khi backend lỗi mạng; nâng cấp hash mật khẩu lên **BCrypt**; bổ sung validation đầy đủ 2 lớp (FE inline errors + BE `@Size`/`@Email`/`@NotBlank`) cho Đăng ký & Đăng nhập; xử lý race-condition đăng ký trùng email.
2. **P0-2 (Quên mật khẩu & Đặt lại mật khẩu):** Xây dựng `PasswordResetTokenEntity` (hết hạn 15–30 phút, dùng 1 lần, rate-limit, không lộ email tồn tại) + giao diện nhập email/mã/mật khẩu mới.
3. **P0-3 (Phân quyền & Xác thực API thật):** Bổ sung cơ chế phiên/JWT token khi đăng nhập thay cho tin tưởng header `X-Actor-Email` thuần túy; kiểm tra quyền ở `InvitationController` và `ExpenseController` (chặn người ngoài ghi chi phí/mời thành viên).
4. **P0-4 (Validation Chuyến đi & Chi tiêu):** Đồng bộ validation FE + BE cho `CreateTripPage` / `TripRequest` và `ExpensesPage` / `ExpenseService` (kiểm tra thành viên hợp lệ).

### Nhóm P1 — Quan trọng
5. **P1-1 (Thuật toán công nợ & Quyết toán thật — T16 & T17):** Triển khai tính công nợ và lưu trạng thái thanh toán thủ công vào MySQL thay cho state RAM.
6. **P1-2 (Frontend Test Suite):** Cài đặt `vitest` + `@testing-library/react` + `@testing-library/jest-dom` cho unit/component test form và `playwright` cho E2E.
7. **P1-3 (Chống double-submit):** Thêm `isSubmitting` + `disabled` cho mọi form (Đăng ký, Đăng nhập, Tạo chuyến đi, Thêm hoạt động, Thêm khoản chi, Gửi lời mời).

### Nhóm P2 — Trải nghiệm người dùng
8. **P2-1:** Đồng bộ `MembersPage.tsx` hiển thị danh sách lời mời đang chờ / hết hạn kèm nút **Gửi lại** và **Thu hồi** từ API T08.
9. **P2-2:** Hiển thị trạng thái loading rõ ràng khi tải chuyến đi/lịch trình/chi tiêu và kiểm tra responsive trên viewport mobile.

### Nhóm P3 — Cải tiến
10. **P3-1:** Tách `codeSplitting` cho Vite bundle để giảm cảnh báo chunk > 500 kB; chuẩn hóa DTO validation cho `UserPreferenceController`.
