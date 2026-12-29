package ra.travel.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank(message = "Họ và tên không được để trống")
            @Size(min = 2, max = 120, message = "Họ và tên phải từ 2 đến 120 ký tự")
            String name,

            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không đúng định dạng")
            @Size(max = 180, message = "Email không được vượt quá 180 ký tự")
            String email,

            @NotBlank(message = "Mật khẩu không được để trống")
            @Size(min = 6, max = 100, message = "Mật khẩu phải từ 6 đến 100 ký tự")
            String password
    ) {}

    public record VerifyEmailRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không đúng định dạng")
            String email,

            @NotBlank(message = "Mã xác nhận không được để trống")
            @Size(min = 6, max = 64, message = "Mã xác nhận không hợp lệ")
            String code
    ) {}

    public record ResendVerificationRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không đúng định dạng")
            String email
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không đúng định dạng")
            @Size(max = 180, message = "Email không được vượt quá 180 ký tự")
            String email,

            @NotBlank(message = "Mật khẩu không được để trống")
            @Size(max = 100, message = "Mật khẩu không được vượt quá 100 ký tự")
            String password
    ) {}

    public record AuthUserResponse(
            Long id,
            String name,
            String email,
            boolean emailVerified,
            String accessToken
    ) {
        public AuthUserResponse(Long id, String name, String email, boolean emailVerified) {
            this(id, name, email, emailVerified, null);
        }
    }

    public record RegisterResponse(
            String message,
            String email,
            long expiresInMinutes,
            String debugOtpCode
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không đúng định dạng")
            @Size(max = 180, message = "Email không được vượt quá 180 ký tự")
            String email
    ) {}

    public record ForgotPasswordResponse(
            String message,
            long expiresInMinutes,
            String debugResetCode
    ) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không đúng định dạng")
            String email,

            @NotBlank(message = "Mã xác nhận không được để trống")
            @Size(min = 6, max = 64, message = "Mã xác nhận không hợp lệ")
            String code,

            @NotBlank(message = "Mật khẩu mới không được để trống")
            @Size(min = 6, max = 100, message = "Mật khẩu mới phải từ 6 đến 100 ký tự")
            String newPassword
    ) {}
}
