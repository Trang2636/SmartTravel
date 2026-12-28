package ra.travel.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.time.Instant;
import java.util.List;

public class InvitationDtos {

    public record SendInvitationsRequest(
            @NotBlank(message = "Email người mời không được để trống")
            @Email(message = "Email người mời không hợp lệ")
            String inviterEmail,

            @NotEmpty(message = "Vui lòng nhập ít nhất một email để mời")
            List<@Email(message = "Có địa chỉ email không hợp lệ") String> emails
    ) {}

    public record InvitationResponse(
            Long id,
            Long tripId,
            String inviterEmail,
            String inviteeEmail,
            String token,
            String status,
            Instant expiresAt,
            Instant createdAt
    ) {}

    public record InvitationActionRequest(
            @NotBlank(message = "Email người thực hiện không được để trống")
            @Email(message = "Email người thực hiện không hợp lệ")
            String actorEmail
    ) {}

    public record InvitationDetailsResponse(
            String token,
            Long tripId,
            String tripTitle,
            String destination,
            String inviterEmail,
            String inviteeEmail,
            String status,
            Instant expiresAt
    ) {}

    public record TripMemberResponse(
            Long id,
            Long tripId,
            String name,
            String email,
            String avatar,
            String role,
            String status
    ) {}
}
