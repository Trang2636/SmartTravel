package ra.travel.controller;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import ra.travel.dto.InvitationDtos.InvitationActionRequest;
import ra.travel.dto.InvitationDtos.InvitationDetailsResponse;
import ra.travel.dto.InvitationDtos.InvitationResponse;
import ra.travel.dto.InvitationDtos.TripMemberResponse;
import ra.travel.service.InvitationTokenService;

@RestController
public class InvitationPublicController {

    private final InvitationTokenService invitationService;

    public InvitationPublicController(InvitationTokenService invitationService) {
        this.invitationService = invitationService;
    }

    @GetMapping("/api/invitations/{token}")
    public InvitationDetailsResponse getInvitationDetails(@PathVariable String token) {
        return invitationService.getInvitationDetails(token);
    }

    @PostMapping("/api/invitations/{token}/accept")
    public TripMemberResponse acceptInvitation(
            @PathVariable String token,
            @Valid @RequestBody InvitationActionRequest request) {
        return invitationService.acceptInvitation(token, request.actorEmail());
    }

    @PostMapping("/api/invitations/{token}/decline")
    public InvitationResponse declineInvitation(
            @PathVariable String token,
            @Valid @RequestBody InvitationActionRequest request) {
        return invitationService.declineInvitation(token, request.actorEmail());
    }

    @GetMapping("/api/trips/{tripId}/members")
    public List<TripMemberResponse> listMembers(@PathVariable Long tripId) {
        return invitationService.listMembers(tripId);
    }

    @DeleteMapping("/api/trips/{tripId}/members/{memberId}")
    public void removeMember(@PathVariable Long tripId, @PathVariable Long memberId) {
        invitationService.removeMember(tripId, memberId);
    }
}
