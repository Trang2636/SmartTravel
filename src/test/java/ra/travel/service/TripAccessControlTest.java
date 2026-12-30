package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.AuthDtos.RegisterRequest;
import ra.travel.dto.AuthDtos.RegisterResponse;
import ra.travel.dto.AuthDtos.VerifyEmailRequest;
import ra.travel.dto.InvitationDtos.InvitationResponse;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;
import ra.travel.exception.AccessDeniedException;

@SpringBootTest
@Transactional
class TripAccessControlTest {

    @Autowired
    private TripService tripService;

    @Autowired
    private TripAccessService tripAccessService;

    @Autowired
    private AuthService authService;

    @Autowired
    private InvitationTokenService invitationService;

    @Test
    void ownerAndJoinedMemberCanEditWhileOutsiderIsBlocked() {
        TripResponse trip = tripService.createTrip(
                new TripRequest(
                        "Đà Nẵng 3N2Đ",
                        "Đà Nẵng",
                        LocalDate.of(2028, 9, 1),
                        LocalDate.of(2028, 9, 3),
                        3,
                        12000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Ẩm thực"),
                        "owner@example.com"
                )
        );

        // Owner can edit and delete
        assertThatCode(() -> tripAccessService.assertCanEditTrip(trip.id(), "owner@example.com"))
                .doesNotThrowAnyException();
        assertThatCode(() -> tripAccessService.assertIsOwner(trip.id(), "owner@example.com"))
                .doesNotThrowAnyException();

        // Outsider cannot edit
        assertThatThrownBy(() -> tripAccessService.assertCanEditTrip(trip.id(), "outsider@example.com"))
                .isInstanceOf(AccessDeniedException.class);

        // Invite and accept member
        List<InvitationResponse> sent = invitationService.sendInvitations(
                trip.id(), "owner@example.com", List.of("member@example.com")
        );
        RegisterResponse reg = authService.register(
                new RegisterRequest("Thành Viên", "member@example.com", "pass123")
        );
        authService.verifyEmail(new VerifyEmailRequest("member@example.com", reg.debugOtpCode()));
        invitationService.acceptInvitation(sent.get(0).token(), "member@example.com");

        // Joined member can edit itinerary, but cannot delete trip (owner-only)
        assertThatCode(() -> tripAccessService.assertCanEditTrip(trip.id(), "member@example.com"))
                .doesNotThrowAnyException();
        assertThatThrownBy(() -> tripAccessService.assertIsOwner(trip.id(), "member@example.com"))
                .isInstanceOf(AccessDeniedException.class);
    }
}
