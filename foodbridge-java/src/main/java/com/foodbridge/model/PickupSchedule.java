package com.foodbridge.model;

import com.foodbridge.model.enums.PickupStatus;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pickup_schedules")
public class PickupSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false, unique = true)
    private DonationRequest request;

    @Column(nullable = false, length = 30)
    private String scheduledDate;

    @Column(nullable = false, length = 60)
    private String scheduledTime;

    @Column(nullable = false, length = 255)
    private String pickupLocation;

    @Column(nullable = false, length = 40)
    private String donorContact;

    @Column(nullable = false, length = 40)
    private String ngoContact;

    @Column(nullable = false, length = 20)
    private String pickupCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PickupStatus status = PickupStatus.SCHEDULED;

    private LocalDateTime ngoConfirmedAt;
    private LocalDateTime donorConfirmedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public DonationRequest getRequest() { return request; }
    public void setRequest(DonationRequest request) { this.request = request; }

    public String getScheduledDate() { return scheduledDate; }
    public void setScheduledDate(String scheduledDate) { this.scheduledDate = scheduledDate; }

    public String getScheduledTime() { return scheduledTime; }
    public void setScheduledTime(String scheduledTime) { this.scheduledTime = scheduledTime; }

    public String getPickupLocation() { return pickupLocation; }
    public void setPickupLocation(String pickupLocation) { this.pickupLocation = pickupLocation; }

    public String getDonorContact() { return donorContact; }
    public void setDonorContact(String donorContact) { this.donorContact = donorContact; }

    public String getNgoContact() { return ngoContact; }
    public void setNgoContact(String ngoContact) { this.ngoContact = ngoContact; }

    public String getPickupCode() { return pickupCode; }
    public void setPickupCode(String pickupCode) { this.pickupCode = pickupCode; }

    public PickupStatus getStatus() { return status; }
    public void setStatus(PickupStatus status) { this.status = status; }

    public LocalDateTime getNgoConfirmedAt() { return ngoConfirmedAt; }
    public void setNgoConfirmedAt(LocalDateTime ngoConfirmedAt) { this.ngoConfirmedAt = ngoConfirmedAt; }

    public LocalDateTime getDonorConfirmedAt() { return donorConfirmedAt; }
    public void setDonorConfirmedAt(LocalDateTime donorConfirmedAt) { this.donorConfirmedAt = donorConfirmedAt; }
}
