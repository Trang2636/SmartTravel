package ra.travel.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.InvitationDtos.InvitationDetailsResponse;
import ra.travel.dto.InvitationDtos.InvitationResponse;
import ra.travel.dto.InvitationDtos.TripMemberResponse;
import ra.travel.entity.InvitationTokenEntity;
import ra.travel.entity.TripEntity;
import ra.travel.entity.TripMemberEntity;
import ra.travel.entity.UserEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.InvitationTokenRepository;
import ra.travel.repository.TripMemberRepository;
import ra.travel.repository.TripRepository;
import ra.travel.repository.UserRepository;

@Service
public class InvitationTokenService {

    public static final Duration INVITATION_TTL = Duration.ofDays(7);

    private final InvitationTokenRepository invitationRepository;
    private final TripRepository tripRepository;
    private final TripMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final MailService mailService;
    private final String frontendBaseUrl;

    public InvitationTokenService(
            InvitationTokenRepository invitationRepository,
            TripRepository tripRepository,
            TripMemberRepository memberRepository,
            UserRepository userRepository,
            MailService mailService,
            @Value("${app.cors.allowed-origins:http://localhost:5173}") String frontendBaseUrl) {
        this.invitationRepository = invitationRepository;
        this.tripRepository = tripRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.mailService = mailService;
        this.frontendBaseUrl = frontendBaseUrl.split(",")[0].trim();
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

    @Transactional
    public List<InvitationResponse> sendInvitations(Long tripId, String inviterEmail, List<String> emails) {
        TripEntity trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId));

        String normalizedInviter = inviterEmail.trim().toLowerCase();
        Set<String> uniqueEmails = new LinkedHashSet<>();
        for (String raw : emails) {
            if (raw != null && !raw.isBlank()) {
                String clean = raw.trim().toLowerCase();
                if (!clean.equals(normalizedInviter)) {
                    uniqueEmails.add(clean);
                }
            }
        }
        if (uniqueEmails.isEmpty()) {
            throw new IllegalArgumentException("Không có email hợp lệ để gửi lời mời.");
        }

        List<InvitationResponse> results = new ArrayList<>();
        for (String invitee : uniqueEmails) {
            invitationRepository
                    .findTopByTripIdAndInviteeEmailIgnoreCaseOrderByCreatedAtDesc(tripId, invitee)
                    .ifPresent(existing -> {
                        if ("PENDING".equals(existing.getStatus())) {
                            existing.setStatus("REVOKED");
                            invitationRepository.save(existing);
                        }
                    });

            InvitationTokenEntity created = createInvitationToken(tripId, normalizedInviter, invitee);
            String inviteLink = frontendBaseUrl + "/?inviteToken=" + created.getToken();
            mailService.sendInvitationEmail(invitee, normalizedInviter, trip.getTitle(), inviteLink);
            results.add(toResponse(created));
        }
        return results;
    }

    @Transactional(readOnly = true)
    public List<InvitationResponse> listInvitations(Long tripId) {
        if (!tripRepository.existsById(tripId)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId);
        }
        return invitationRepository.findByTripIdOrderByCreatedAtDesc(tripId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public InvitationResponse resendInvitation(Long tripId, Long invitationId, String actorEmail) {
        TripEntity trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId));
        InvitationTokenEntity existing = invitationRepository.findById(invitationId)
                .filter(inv -> inv.getTripId().equals(tripId))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lời mời."));

        if ("ACCEPTED".equals(existing.getStatus())) {
            throw new IllegalArgumentException("Thành viên này đã tham gia chuyến đi.");
        }
        existing.setStatus("REVOKED");
        invitationRepository.save(existing);

        InvitationTokenEntity fresh = createInvitationToken(
                tripId,
                actorEmail != null && !actorEmail.isBlank() ? actorEmail : existing.getInviterEmail(),
                existing.getInviteeEmail()
        );
        String inviteLink = frontendBaseUrl + "/?inviteToken=" + fresh.getToken();
        mailService.sendInvitationEmail(
                fresh.getInviteeEmail(),
                fresh.getInviterEmail(),
                trip.getTitle(),
                inviteLink
        );
        return toResponse(fresh);
    }

    @Transactional
    public InvitationResponse revokeInvitation(Long tripId, Long invitationId) {
        InvitationTokenEntity existing = invitationRepository.findById(invitationId)
                .filter(inv -> inv.getTripId().equals(tripId))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lời mời."));
        if ("ACCEPTED".equals(existing.getStatus())) {
            throw new IllegalArgumentException("Không thể thu hồi lời mời đã được chấp nhận.");
        }
        existing.setStatus("REVOKED");
        return toResponse(invitationRepository.save(existing));
    }

    @Transactional(readOnly = true)
    public InvitationDetailsResponse getInvitationDetails(String token) {
        InvitationTokenEntity inv = invitationRepository.findByToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Liên kết lời mời không tồn tại."));
        TripEntity trip = tripRepository.findById(inv.getTripId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyến đi."));
        String effectiveStatus = inv.getStatus();
        if ("PENDING".equals(effectiveStatus) && Instant.now().isAfter(inv.getExpiresAt())) {
            effectiveStatus = "EXPIRED";
        }
        return new InvitationDetailsResponse(
                inv.getToken(),
                trip.getId(),
                trip.getTitle(),
                trip.getDestination(),
                inv.getInviterEmail(),
                inv.getInviteeEmail(),
                effectiveStatus,
                inv.getExpiresAt()
        );
    }

    @Transactional
    public TripMemberResponse acceptInvitation(String token, String actorEmail) {
        if (actorEmail == null || actorEmail.isBlank()) {
            throw new IllegalArgumentException("Vui lòng đăng nhập bằng email được mời trước khi chấp nhận.");
        }
        String normalizedActor = actorEmail.trim().toLowerCase();
        UserEntity actor = userRepository.findByEmailIgnoreCase(normalizedActor)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Tài khoản " + normalizedActor + " chưa đăng ký hoặc chưa xác minh email."
                ));

        InvitationTokenEntity inv = validateForAcceptance(token, actor.getEmail(), actor.isEmailVerified());
        inv.setStatus("ACCEPTED");
        invitationRepository.save(inv);

        TripMemberEntity member = memberRepository
                .findByTripIdAndEmailIgnoreCase(inv.getTripId(), actor.getEmail())
                .orElseGet(TripMemberEntity::new);
        member.setTripId(inv.getTripId());
        member.setName(actor.getName());
        member.setEmail(actor.getEmail());
        member.setRole("Thành viên");
        member.setStatus("Đã tham gia");
        TripMemberEntity saved = memberRepository.save(member);
        return toMemberResponse(saved);
    }

    @Transactional
    public InvitationResponse declineInvitation(String token, String actorEmail) {
        InvitationTokenEntity inv = invitationRepository.findByToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Liên kết lời mời không tồn tại."));
        if (actorEmail == null || !inv.getInviteeEmail().equalsIgnoreCase(actorEmail.trim())) {
            throw new IllegalArgumentException("Email đăng nhập không khớp với email được mời.");
        }
        if (!"PENDING".equals(inv.getStatus())) {
            throw new IllegalArgumentException("Lời mời này không còn ở trạng thái chờ xử lý.");
        }
        inv.setStatus("DECLINED");
        return toResponse(invitationRepository.save(inv));
    }

    @Transactional(readOnly = true)
    public List<TripMemberResponse> listMembers(Long tripId) {
        if (!tripRepository.existsById(tripId)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId);
        }
        return memberRepository.findByTripIdOrderByJoinedAtAsc(tripId)
                .stream()
                .map(this::toMemberResponse)
                .toList();
    }

    @Transactional
    public void removeMember(Long tripId, Long memberId) {
        TripMemberEntity member = memberRepository.findById(memberId)
                .filter(m -> m.getTripId().equals(tripId))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thành viên."));
        if ("Chủ chuyến đi".equals(member.getRole())) {
            throw new IllegalArgumentException("Không thể xóa chủ chuyến đi.");
        }
        memberRepository.delete(member);
    }

    private TripMemberResponse toMemberResponse(TripMemberEntity m) {
        return new TripMemberResponse(
                m.getId(),
                m.getTripId(),
                m.getName(),
                m.getEmail(),
                m.getAvatar(),
                m.getRole(),
                m.getStatus()
        );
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

    private InvitationResponse toResponse(InvitationTokenEntity e) {
        String effectiveStatus = e.getStatus();
        if ("PENDING".equals(effectiveStatus) && Instant.now().isAfter(e.getExpiresAt())) {
            effectiveStatus = "EXPIRED";
        }
        return new InvitationResponse(
                e.getId(),
                e.getTripId(),
                e.getInviterEmail(),
                e.getInviteeEmail(),
                e.getToken(),
                effectiveStatus,
                e.getExpiresAt(),
                e.getCreatedAt()
        );
    }
}
