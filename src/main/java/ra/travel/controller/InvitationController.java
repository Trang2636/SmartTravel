package ra.travel.controller;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ra.travel.dto.InvitationDtos.InvitationActionRequest;
import ra.travel.dto.InvitationDtos.InvitationResponse;
import ra.travel.dto.InvitationDtos.SendInvitationsRequest;
import ra.travel.service.AuthTokenService;
import ra.travel.service.InvitationTokenService;
import ra.travel.service.TripAccessService;

@RestController
@RequestMapping("/api/trips/{tripId}/invitations")
public class InvitationController {

    private final InvitationTokenService invitationService;
    private final TripAccessService tripAccessService;
    private final AuthTokenService authTokenService;

    public InvitationController(
            InvitationTokenService invitationService,
            TripAccessService tripAccessService,
            AuthTokenService authTokenService) {
        this.invitationService = invitationService;
        this.tripAccessService = tripAccessService;
        this.authTokenService = authTokenService;
    }

    @GetMapping
    public List<InvitationResponse> listInvitations(@PathVariable Long tripId) {
        return invitationService.listInvitations(tripId);
    }

    @PostMapping
    public ResponseEntity<List<InvitationResponse>> sendInvitations(
            @PathVariable Long tripId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @Valid @RequestBody SendInvitationsRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertIsOwner(tripId, actor);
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
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @RequestBody(required = false) InvitationActionRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertIsOwner(tripId, actor);
        String inviter = request != null ? request.actorEmail() : actor;
        return invitationService.resendInvitation(tripId, invitationId, inviter);
    }

    @PostMapping("/{invitationId}/revoke")
    public InvitationResponse revokeInvitation(
            @PathVariable Long tripId,
            @PathVariable Long invitationId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertIsOwner(tripId, actor);
        return invitationService.revokeInvitation(tripId, invitationId);
    }
}
