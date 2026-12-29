package ra.travel.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(
        name = "settlement_statuses",
        uniqueConstraints = @UniqueConstraint(columnNames = {"tripId", "settlementKey"})
)
public class SettlementStatusEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long tripId;

    @Column(nullable = false, length = 180)
    private String settlementKey;

    @Column(nullable = false, length = 120)
    private String fromMemberId;

    @Column(nullable = false, length = 120)
    private String toMemberId;

    @Column(nullable = false)
    private Long amount;

    @Column(nullable = false)
    private boolean paid = false;

    private Instant paidAt;

    @Column(length = 180)
    private String updatedByEmail;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getTripId() { return tripId; }
    public void setTripId(Long tripId) { this.tripId = tripId; }

    public String getSettlementKey() { return settlementKey; }
    public void setSettlementKey(String settlementKey) { this.settlementKey = settlementKey; }

    public String getFromMemberId() { return fromMemberId; }
    public void setFromMemberId(String fromMemberId) { this.fromMemberId = fromMemberId; }

    public String getToMemberId() { return toMemberId; }
    public void setToMemberId(String toMemberId) { this.toMemberId = toMemberId; }

    public Long getAmount() { return amount; }
    public void setAmount(Long amount) { this.amount = amount; }

    public boolean isPaid() { return paid; }
    public void setPaid(boolean paid) { this.paid = paid; }

    public Instant getPaidAt() { return paidAt; }
    public void setPaidAt(Instant paidAt) { this.paidAt = paidAt; }

    public String getUpdatedByEmail() { return updatedByEmail; }
    public void setUpdatedByEmail(String updatedByEmail) { this.updatedByEmail = updatedByEmail; }
}
