package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;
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
import ra.travel.dto.InvitationDtos.InvitationDetailsResponse;
import ra.travel.dto.InvitationDtos.InvitationResponse;
import ra.travel.dto.InvitationDtos.TripMemberResponse;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;

@SpringBootTest
@Transactional
class TripMemberAcceptanceTest {

    @Autowired
    private TripService tripService;

    @Autowired
    private AuthService authService;

    @Autowired
    private InvitationTokenService invitationService;

    @Test
    void acceptInvitationRequiresMatchingVerifiedEmailAndAddsMember() {
        TripResponse trip = tripService.createTrip(
                new TripRequest(
                        "Hội An 3N2Đ",
                        "Hội An, Quảng Nam",
                        LocalDate.of(2028, 9, 10),
                        LocalDate.of(2028, 9, 12),
                        3,
                        12000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Văn hóa và lịch sử")
                )
        );

        List<InvitationResponse> sent = invitationService.sendInvitations(
                trip.id(),
                "owner@example.com",
                List.of("invited.friend@example.com")
        );
        String token = sent.get(0).token();

        InvitationDetailsResponse details = invitationService.getInvitationDetails(token);
        assertThat(details.tripTitle()).isEqualTo("Hội An 3N2Đ");
        assertThat(details.status()).isEqualTo("PENDING");

        // Register invited user (unverified initially)
        RegisterResponse reg = authService.register(
                new RegisterRequest("Lê Chi", "invited.friend@example.com", "pass123")
        );

        // Unverified email cannot accept
        assertThatThrownBy(() -> invitationService.acceptInvitation(token, "invited.friend@example.com"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("xác minh");

        // Another verified user cannot use forwarded link
        RegisterResponse otherReg = authService.register(
                new RegisterRequest("Người Lạ", "other.person@example.com", "pass123")
        );
        authService.verifyEmail(new VerifyEmailRequest("other.person@example.com", otherReg.debugOtpCode()));
        assertThatThrownBy(() -> invitationService.acceptInvitation(token, "other.person@example.com"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("không khớp");

        // Verify invited user's email and accept
        authService.verifyEmail(new VerifyEmailRequest("invited.friend@example.com", reg.debugOtpCode()));
        TripMemberResponse member = invitationService.acceptInvitation(token, "invited.friend@example.com");

        assertThat(member.email()).isEqualTo("invited.friend@example.com");
        assertThat(member.status()).isEqualTo("Đã tham gia");
        assertThat(invitationService.listMembers(trip.id())).hasSize(1);
    }

    @Test
    void declineInvitationUpdatesStatus() {
        TripResponse trip = tripService.createTrip(
                new TripRequest(
                        "Sa Pa 2N1Đ",
                        "Sa Pa",
                        LocalDate.of(2028, 10, 1),
                        LocalDate.of(2028, 10, 2),
                        2,
                        8000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Thiên nhiên")
                )
        );
        String token = invitationService.sendInvitations(
                trip.id(), "owner@example.com", List.of("decline@example.com")
        ).get(0).token();

        InvitationResponse declined = invitationService.declineInvitation(token, "decline@example.com");
        assertThat(declined.status()).isEqualTo("DECLINED");
    }
}
