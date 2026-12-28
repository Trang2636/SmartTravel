package ra.travel.controller;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ra.travel.dto.InvitationDtos.InvitationActionRequest;
import ra.travel.dto.InvitationDtos.InvitationResponse;
import ra.travel.dto.InvitationDtos.SendInvitationsRequest;
import ra.travel.service.InvitationTokenService;

@RestController
@RequestMapping("/api/trips/{tripId}/invitations")
public class InvitationController {

    private final InvitationTokenService invitationService;

    public InvitationController(InvitationTokenService invitationService) {
        this.invitationService = invitationService;
    }

    @GetMapping
    public List<InvitationResponse> listInvitations(@PathVariable Long tripId) {
        return invitationService.listInvitations(tripId);
    }

    @PostMapping
    public ResponseEntity<List<InvitationResponse>> sendInvitations(
            @PathVariable Long tripId,
            @Valid @RequestBody SendInvitationsRequest request) {
        List<InvitationResponse> sent = invitationService.sendInvitations(
                tripId,
                request.inviterEmail(),
                request.emails()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(sent);
    }

    @PostMapping("/{invitationId}/resend")
    public InvitationResponse resendInvitation(
            @PathVariable Long tripId,
            @PathVariable Long invitationId,
            @RequestBody(required = false) InvitationActionRequest request) {
        String actor = request != null ? request.actorEmail() : null;
        return invitationService.resendInvitation(tripId, invitationId, actor);
    }

    @PostMapping("/{invitationId}/revoke")
    public InvitationResponse revokeInvitation(
            @PathVariable Long tripId,
            @PathVariable Long invitationId) {
        return invitationService.revokeInvitation(tripId, invitationId);
    }
}
