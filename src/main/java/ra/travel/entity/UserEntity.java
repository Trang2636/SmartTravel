package ra.travel.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "users")
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(nullable = false, length = 255)
    private String passwordHash;

    @Column(nullable = false)
    private boolean emailVerified = false;

    @Column(length = 30)
    private String phone = "";

    @Column(columnDefinition = "TEXT")
    private String avatar = "";

    @Column(length = 40)
    private String preferredLanguage = "Tiếng Việt";

    @Column(length = 20)
    private String defaultCurrency = "VND (₫)";

    private boolean notifyEmailInvites = true;
    private boolean notifyItineraryReminders = true;
    private boolean notifyExpenseUpdates = true;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_default_preferences", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "preference", length = 100)
    private List<String> defaultPreferences = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }

    public String getPreferredLanguage() { return preferredLanguage; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }

    public String getDefaultCurrency() { return defaultCurrency; }
    public void setDefaultCurrency(String defaultCurrency) { this.defaultCurrency = defaultCurrency; }

    public boolean isNotifyEmailInvites() { return notifyEmailInvites; }
    public void setNotifyEmailInvites(boolean notifyEmailInvites) { this.notifyEmailInvites = notifyEmailInvites; }

    public boolean isNotifyItineraryReminders() { return notifyItineraryReminders; }
    public void setNotifyItineraryReminders(boolean notifyItineraryReminders) { this.notifyItineraryReminders = notifyItineraryReminders; }

    public boolean isNotifyExpenseUpdates() { return notifyExpenseUpdates; }
    public void setNotifyExpenseUpdates(boolean notifyExpenseUpdates) { this.notifyExpenseUpdates = notifyExpenseUpdates; }

    public List<String> getDefaultPreferences() { return defaultPreferences; }
    public void setDefaultPreferences(List<String> defaultPreferences) { this.defaultPreferences = defaultPreferences; }

    public Instant getCreatedAt() { return createdAt; }
}
