package ra.travel.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.InvitationDtos.InvitationResponse;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;

@SpringBootTest
@Transactional
class InvitationApiTest {

    @Autowired
    private TripService tripService;

    @Autowired
    private InvitationTokenService invitationService;

    @Test
    void sendListResendAndRevokeInvitations() {
        TripResponse trip = tripService.createTrip(
                new TripRequest(
                        "Đà Lạt Nhóm Bạn",
                        "Đà Lạt",
                        LocalDate.of(2026, 8, 1),
                        LocalDate.of(2026, 8, 4),
                        3,
                        15000000L,
                        null, null, null, null, null, null, null, null,
                        List.of("Thiên nhiên")
                )
        );

        List<InvitationResponse> sent = invitationService.sendInvitations(
                trip.id(),
                "nguyen.an@example.com",
                List.of("tran.binh@example.com", "le.chi@example.com", "nguyen.an@example.com")
        );

        // Self-invite is ignored; 2 valid invitations created
        assertThat(sent).hasSize(2);
        assertThat(sent).allSatisfy(inv -> {
            assertThat(inv.status()).isEqualTo("PENDING");
            assertThat(inv.token()).isNotBlank();
        });

        List<InvitationResponse> listed = invitationService.listInvitations(trip.id());
        assertThat(listed).hasSize(2);

        InvitationResponse first = sent.get(0);
        InvitationResponse resent = invitationService.resendInvitation(
                trip.id(), first.id(), "nguyen.an@example.com"
        );
        assertThat(resent.token()).isNotEqualTo(first.token());
        assertThat(resent.status()).isEqualTo("PENDING");

        InvitationResponse revoked = invitationService.revokeInvitation(trip.id(), resent.id());
        assertThat(revoked.status()).isEqualTo("REVOKED");
    }
}
