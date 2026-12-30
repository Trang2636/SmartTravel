package ra.travel.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);
    private static final String SENDER_NAME = "Smart Travel Planner";

    private final JavaMailSender mailSender;
    private final boolean mailEnabled;
    private final String fromAddress;

    public MailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${app.mail.enabled:false}") boolean mailEnabled,
            @Value("${app.mail.from:no-reply@smarttravel.local}") String fromAddress) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
    }

    public void sendVerificationEmail(String toEmail, String userName, String otpCode, String token) {
        String subject = "[Smart Travel Planner] Mã xác nhận email";
        String body = """
                Mã xác nhận: %s
                Hiệu lực: 30 phút
                """.formatted(otpCode).trim();

        sendOrLog(toEmail, subject, body);
    }

    public void sendPasswordResetEmail(String toEmail, String userName, String resetCode, String token) {
        String subject = "[Smart Travel Planner] Mã đặt lại mật khẩu";
        String body = """
                Mã đặt lại mật khẩu: %s
                Hiệu lực: 15 phút
                """.formatted(resetCode).trim();

        sendOrLog(toEmail, subject, body);
    }

    public void sendInvitationEmail(
            String toEmail,
            String inviterEmail,
            String tripTitle,
            String inviteLink) {
        String subject = "[Smart Travel Planner] Lời mời tham gia chuyến đi: " + tripTitle;
        String body = """
                Xin chào,

                %s đã mời bạn tham gia chuyến đi "%s" trên Smart Travel Planner.
                Nhấp vào liên kết sau để xác nhận tham gia (hết hạn sau 7 ngày):
                %s

                Lưu ý: Bạn cần đăng nhập hoặc đăng ký bằng chính địa chỉ email %s đã xác minh.
                """.formatted(inviterEmail, tripTitle, inviteLink, toEmail);

        sendOrLog(toEmail, subject, body);
    }

    private void sendOrLog(String to, String subject, String body) {
        if (mailEnabled && mailSender != null) {
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
                helper.setFrom(fromAddress, SENDER_NAME);
                helper.setTo(to);
                helper.setSubject(subject);
                helper.setText(body, false);
                mailSender.send(message);
                log.info("Đã gửi email tới {} với tiêu đề: {}", to, subject);
            } catch (Exception ex) {
                log.error("Lỗi gửi email SMTP tới {}: {}", to, ex.getMessage());
                throw new IllegalArgumentException(
                        "Không thể gửi email xác nhận. Vui lòng kiểm tra cấu hình SMTP (MAIL_USERNAME / MAIL_PASSWORD)."
                );
            }
        } else {
            log.info("[MAIL-TEST-MODE] Gửi tới: {} | Tiêu đề: {}\n{}", to, subject, body);
        }
    }
}
