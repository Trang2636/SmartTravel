package ra.travel.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "itinerary_activities")
public class ItineraryActivityEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long tripId;

    @Column(nullable = false)
    private int dayNumber;

    @Column(nullable = false, length = 50)
    private String timeRange;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 600)
    private String description;

    @Column(nullable = false)
    private long cost;

    @Column(length = 80)
    private String travelDuration;

    @Column(nullable = false, length = 50)
    private String category;

    private double lng;
    private double lat;

    @Column(length = 250)
    private String address;

    @Column(nullable = false)
    private int sortOrder;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getTripId() { return tripId; }
    public void setTripId(Long tripId) { this.tripId = tripId; }

    public int getDayNumber() { return dayNumber; }
    public void setDayNumber(int dayNumber) { this.dayNumber = dayNumber; }

    public String getTimeRange() { return timeRange; }
    public void setTimeRange(String timeRange) { this.timeRange = timeRange; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public long getCost() { return cost; }
    public void setCost(long cost) { this.cost = cost; }

    public String getTravelDuration() { return travelDuration; }
    public void setTravelDuration(String travelDuration) { this.travelDuration = travelDuration; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public double getLng() { return lng; }
    public void setLng(double lng) { this.lng = lng; }

    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
