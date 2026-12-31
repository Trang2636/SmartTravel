package ra.travel.controller;

import jakarta.validation.Valid;
import java.util.ArrayList;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ra.travel.dto.BudgetAndPreferenceDtos.UserPreferencesDto;
import ra.travel.entity.UserEntity;
import ra.travel.repository.UserRepository;

@RestController
@RequestMapping("/api/users/preferences")
public class UserPreferenceController {

    private final UserRepository userRepository;

    public UserPreferenceController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public UserPreferencesDto getPreferences(@RequestParam String email) {
        String normalized = email.trim().toLowerCase();
        return userRepository.findByEmailIgnoreCase(normalized)
                .map(this::toDto)
                .orElseGet(() -> new UserPreferencesDto(
                        normalized,
                        "Người dùng",
                        "",
                        "Tiếng Việt",
                        "VND (₫)",
                        true,
                        true,
                        true,
                        new ArrayList<>(),
                        ""
                ));
    }

    @PutMapping
    @Transactional
    public UserPreferencesDto updatePreferences(@Valid @RequestBody UserPreferencesDto request) {
        if (request.email() == null || request.email().isBlank()) {
            throw new IllegalArgumentException("Email không được để trống");
        }
        String normalized = request.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(normalized).orElseGet(() -> {
            UserEntity created = new UserEntity();
            created.setEmail(normalized);
            created.setName(request.name() != null && !request.name().isBlank() ? request.name().trim() : "Người dùng");
            created.setPasswordHash("profile_placeholder");
            created.setEmailVerified(false);
            return created;
        });

        if (request.name() != null && !request.name().isBlank()) {
            user.setName(request.name().trim());
        }
        if (request.phone() != null) {
            user.setPhone(request.phone().trim());
        }
        if (request.avatar() != null) {
            String trimmedAvatar = request.avatar().trim();
            if (trimmedAvatar.length() > 65000) {
                throw new IllegalArgumentException("Ảnh đại diện vượt quá kích thước cho phép.");
            }
            user.setAvatar(trimmedAvatar);
        }
        if (request.language() != null && !request.language().isBlank()) {
            user.setPreferredLanguage(request.language().trim());
        }
        if (request.currency() != null && !request.currency().isBlank()) {
            user.setDefaultCurrency(request.currency().trim());
        }
        user.setNotifyEmailInvites(request.emailInvites());
        user.setNotifyItineraryReminders(request.itineraryReminders());
        user.setNotifyExpenseUpdates(request.expenseUpdates());
        if (request.defaultPreferences() != null) {
            user.setDefaultPreferences(new ArrayList<>(request.defaultPreferences()));
        }

        return toDto(userRepository.save(user));
    }

    private UserPreferencesDto toDto(UserEntity u) {
        return new UserPreferencesDto(
                u.getEmail(),
                u.getName(),
                u.getPhone(),
                u.getPreferredLanguage(),
                u.getDefaultCurrency(),
                u.isNotifyEmailInvites(),
                u.isNotifyItineraryReminders(),
                u.isNotifyExpenseUpdates(),
                new ArrayList<>(u.getDefaultPreferences()),
                u.getAvatar() != null ? u.getAvatar() : ""
        );
    }
}
