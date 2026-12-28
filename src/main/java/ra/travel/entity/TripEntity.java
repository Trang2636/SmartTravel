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
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "trips")
public class TripEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(nullable = false, length = 180)
    private String destination;

    @Column(length = 180)
    private String ownerEmail;

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private LocalDate endDate;

    @Column(nullable = false)
    private Integer memberCount = 1;

    @Column(nullable = false)
    private Long totalBudget = 0L;

    @Column(nullable = false, length = 60)
    private String status = "Đang lập kế hoạch";

    @Column(length = 500)
    private String image;

    private Double centerLng = 108.441;
    private Double centerLat = 11.941;

    private Long accommodationBudget = 0L;
    private Long foodBudget = 0L;
    private Long transportBudget = 0L;
    private Long activitiesBudget = 0L;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "trip_preferences", joinColumns = @JoinColumn(name = "trip_id"))
    @Column(name = "preference", length = 100)
    private List<String> preferences = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }

    public String getOwnerEmail() { return ownerEmail; }
    public void setOwnerEmail(String ownerEmail) { this.ownerEmail = ownerEmail; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public Integer getMemberCount() { return memberCount; }
    public void setMemberCount(Integer memberCount) { this.memberCount = memberCount; }

    public Long getTotalBudget() { return totalBudget; }
    public void setTotalBudget(Long totalBudget) { this.totalBudget = totalBudget; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public Double getCenterLng() { return centerLng; }
    public void setCenterLng(Double centerLng) { this.centerLng = centerLng; }

    public Double getCenterLat() { return centerLat; }
    public void setCenterLat(Double centerLat) { this.centerLat = centerLat; }

    public Long getAccommodationBudget() { return accommodationBudget; }
    public void setAccommodationBudget(Long accommodationBudget) { this.accommodationBudget = accommodationBudget; }

    public Long getFoodBudget() { return foodBudget; }
    public void setFoodBudget(Long foodBudget) { this.foodBudget = foodBudget; }

    public Long getTransportBudget() { return transportBudget; }
    public void setTransportBudget(Long transportBudget) { this.transportBudget = transportBudget; }

    public Long getActivitiesBudget() { return activitiesBudget; }
    public void setActivitiesBudget(Long activitiesBudget) { this.activitiesBudget = activitiesBudget; }

    public List<String> getPreferences() { return preferences; }
    public void setPreferences(List<String> preferences) { this.preferences = preferences; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
