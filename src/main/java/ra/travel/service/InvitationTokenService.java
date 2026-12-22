package ra.travel.service;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.entity.InvitationTokenEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.InvitationTokenRepository;

@Service
public class InvitationTokenService {

    public static final Duration INVITATION_TTL = Duration.ofDays(7);

    private final InvitationTokenRepository invitationRepository;

    public InvitationTokenService(InvitationTokenRepository invitationRepository) {
        this.invitationRepository = invitationRepository;
    }

    @Transactional
    public InvitationTokenEntity createInvitationToken(
            Long tripId,
            String inviterEmail,
            String inviteeEmail) {
        InvitationTokenEntity entity = new InvitationTokenEntity();
        entity.setTripId(tripId);
        entity.setInviterEmail(inviterEmail.trim().toLowerCase());
        entity.setInviteeEmail(inviteeEmail.trim().toLowerCase());
        entity.setToken(UUID.randomUUID().toString().replace("-", ""));
        entity.setStatus("PENDING");
        entity.setExpiresAt(Instant.now().plus(INVITATION_TTL));
        return invitationRepository.save(entity);
    }

    @Transactional(readOnly = true)
    public InvitationTokenEntity validateForAcceptance(String token, String actorEmail, boolean actorEmailVerified) {
        InvitationTokenEntity invitation = invitationRepository.findByToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Liên kết lời mời không tồn tại."));

        if ("REVOKED".equals(invitation.getStatus())) {
            throw new IllegalArgumentException("Lời mời này đã bị thu hồi.");
        }
        if (!"PENDING".equals(invitation.getStatus())) {
            throw new IllegalArgumentException("Lời mời này không còn ở trạng thái chờ xử lý.");
        }
        if (Instant.now().isAfter(invitation.getExpiresAt())) {
            throw new IllegalArgumentException("Lời mời đã hết hạn sau 7 ngày.");
        }
        if (!actorEmailVerified) {
            throw new IllegalArgumentException("Tài khoản của bạn cần xác minh email trước khi tham gia.");
        }
        if (actorEmail == null || !invitation.getInviteeEmail().equalsIgnoreCase(actorEmail.trim())) {
            throw new IllegalArgumentException("Email đăng nhập không khớp với email được mời.");
        }

        return invitation;
    }

    @Transactional
    public InvitationTokenEntity revokeToken(String token) {
        InvitationTokenEntity invitation = invitationRepository.findByToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lời mời."));
        invitation.setStatus("REVOKED");
        return invitationRepository.save(invitation);
    }
}
