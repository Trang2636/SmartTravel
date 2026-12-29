package ra.travel.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import ra.travel.exception.UnauthorizedException;

@Service
public class AuthTokenService {

    private static final Duration TOKEN_TTL = Duration.ofHours(24);
    private final byte[] secretBytes;

    public AuthTokenService(
            @Value("${app.auth.token-secret:smart-travel-dev-secret-change-in-prod}") String secret) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
    }

    public String issueToken(String email) {
        String normalized = email.trim().toLowerCase();
        long exp = Instant.now().plus(TOKEN_TTL).getEpochSecond();
        String payload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString((normalized + "|" + exp).getBytes(StandardCharsets.UTF_8));
        String sig = sign(payload);
        return payload + "." + sig;
    }

    public String verifyAndExtractEmail(String token) {
        if (token == null || !token.contains(".")) {
            throw new UnauthorizedException("Phiên đăng nhập không hợp lệ.");
        }
        String[] parts = token.split("\\.", 2);
        String expectedSig = sign(parts[0]);
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                parts[1].getBytes(StandardCharsets.UTF_8))) {
            throw new UnauthorizedException("Token xác thực không hợp lệ.");
        }
        String decoded = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
        String[] fields = decoded.split("\\|", 2);
        if (fields.length != 2) {
            throw new UnauthorizedException("Token xác thực không hợp lệ.");
        }
        long exp = Long.parseLong(fields[1]);
        if (Instant.now().getEpochSecond() > exp) {
            throw new UnauthorizedException("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        }
        return fields[0];
    }

    public String resolveActorEmail(String authorizationHeader, String fallbackActorEmail) {
        if (authorizationHeader != null && !authorizationHeader.isBlank()) {
            if (!authorizationHeader.startsWith("Bearer ")) {
                throw new UnauthorizedException("Định dạng Authorization header không hợp lệ.");
            }
            String token = authorizationHeader.substring(7).trim();
            return verifyAndExtractEmail(token);
        }
        return fallbackActorEmail;
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC signing unavailable", ex);
        }
    }
}
