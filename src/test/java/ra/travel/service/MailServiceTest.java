package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.util.Properties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;

class MailServiceTest {

    @Test
    @SuppressWarnings("unchecked")
    void sendsVerificationEmailWithProjectSenderNameAndConciseCodeBody() throws Exception {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mailSender);

        MailService mailService = new MailService(provider, true, "sender@example.com");
        mailService.sendVerificationEmail("user@example.com", "Nguyễn An", "482910", "raw-uuid-token");

        verify(mailSender).send(mimeMessage);
        InternetAddress from = (InternetAddress) mimeMessage.getFrom()[0];
        assertThat(from.getPersonal()).isEqualTo("Smart Travel Planner");
        assertThat(from.getAddress()).isEqualTo("sender@example.com");

        String content = String.valueOf(mimeMessage.getContent()).trim();
        assertThat(content).isEqualTo("Mã xác nhận: 482910\nHiệu lực: 30 phút");
        assertThat(content).doesNotContain("raw-uuid-token");
    }

    @Test
    @SuppressWarnings("unchecked")
    void sendsPasswordResetEmailWithProjectSenderNameAndConciseCodeBody() throws Exception {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mailSender);

        MailService mailService = new MailService(provider, true, "sender@example.com");
        mailService.sendPasswordResetEmail("user@example.com", "Nguyễn An", "913572", "reset-uuid-token");

        verify(mailSender).send(mimeMessage);
        String content = String.valueOf(mimeMessage.getContent()).trim();
        assertThat(content).isEqualTo("Mã đặt lại mật khẩu: 913572\nHiệu lực: 15 phút");
    }
}
