package com.foodbridge.dto;

import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.Notification;
import com.foodbridge.model.PickupSchedule;
import com.foodbridge.model.User;
import com.foodbridge.model.enums.*;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class ApiDtos {

    public record RegisterRequest(
        @NotBlank String fullName,
        @NotBlank @Email String email,
        @NotBlank String phone,
        @NotBlank @Size(min = 6) String password,
        @NotNull Role role,
        @NotBlank String organizationName,
        @NotBlank String organizationType,
        @NotBlank String address,
        @NotBlank String city,
        String registrationDocNumber
    ) {}

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
    ) {}

    public record UpdateProfileRequest(
        @NotBlank String fullName,
        @NotBlank String phone,
        @NotBlank String organizationName,
        @NotBlank String organizationType,
        @NotBlank String address,
        @NotBlank String city
    ) {}

    public record UserView(
        Long id,
        String fullName,
        String email,
        String phone,
        Role role,
        String organizationName,
        String organizationType,
        String address,
        String city,
        String registrationDocNumber,
        VerificationStatus verificationStatus,
        String verificationNotes,
        AccountStatus accountStatus,
        LocalDateTime createdAt
    ) {
        public static UserView from(User u) {
            return new UserView(
                u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole(),
                u.getOrganizationName(), u.getOrganizationType(), u.getAddress(), u.getCity(),
                u.getRegistrationDocNumber(), u.getVerificationStatus(), u.getVerificationNotes(),
                u.getAccountStatus(), u.getCreatedAt()
            );
        }
    }

    public record AuthResponse(String token, UserView user) {}

    public record CreateDonationRequest(
        @NotBlank String foodName,
        @NotNull FoodCategory category,
        @NotBlank String dietaryType,
        @NotNull @Min(1) Integer totalQuantity,
        @NotBlank String unit,
        @NotNull LocalDateTime preparationTime,
        @NotNull LocalDateTime pickupDeadline,
        @NotNull StorageCondition storageConditions,
        @NotBlank String allergens,
        @AssertTrue(message = "Food safety checklist must be confirmed.") Boolean safetyChecklistConfirmed,
        @NotBlank String pickupAddress,
        @NotBlank String city,
        @NotBlank String contactPhone,
        String notes,
        String imageUrl
    ) {}

    public record DonationView(
        Long id,
        Long donorId,
        String donorName,
        String donorOrganization,
        String donorOrganizationType,
        String foodName,
        FoodCategory category,
        String dietaryType,
        Integer totalQuantity,
        Integer remainingQuantity,
        String unit,
        LocalDateTime preparationTime,
        LocalDateTime pickupDeadline,
        StorageCondition storageConditions,
        String allergens,
        Boolean safetyChecklistConfirmed,
        String pickupAddress,
        String city,
        String contactPhone,
        String notes,
        String imageUrl,
        DonationStatus status,
        String flaggedReason,
        LocalDateTime createdAt
    ) {
        public static DonationView from(FoodDonation d) {
            return new DonationView(
                d.getId(), d.getDonor().getId(), d.getDonor().getFullName(),
                d.getDonor().getOrganizationName(), d.getDonor().getOrganizationType(),
                d.getFoodName(), d.getCategory(), d.getDietaryType(),
                d.getTotalQuantity(), d.getRemainingQuantity(), d.getUnit(),
                d.getPreparationTime(), d.getPickupDeadline(), d.getStorageConditions(),
                d.getAllergens(), d.getSafetyChecklistConfirmed(),
                d.getPickupAddress(), d.getCity(), d.getContactPhone(),
                d.getNotes(), d.getImageUrl(), d.getStatus(), d.getFlaggedReason(), d.getCreatedAt()
            );
        }
    }

    public record SubmitRequestBody(
        @NotNull Long donationId,
        @NotNull @Min(1) Integer requestedQuantity,
        @NotBlank String expectedPickupTime,
        @NotNull @Min(1) Integer peopleToServe,
        String message
    ) {}

    public record RejectRequestBody(String rejectionReason) {}

    public record UpdatePickupStatusBody(@NotNull PickupStatus status) {}

    public record PickupView(
        Long id,
        String scheduledDate,
        String scheduledTime,
        String pickupLocation,
        String donorContact,
        String ngoContact,
        String pickupCode,
        PickupStatus status,
        LocalDateTime ngoConfirmedAt,
        LocalDateTime donorConfirmedAt
    ) {
        public static PickupView from(PickupSchedule p) {
            if (p == null) return null;
            return new PickupView(
                p.getId(), p.getScheduledDate(), p.getScheduledTime(),
                p.getPickupLocation(), p.getDonorContact(), p.getNgoContact(),
                p.getPickupCode(), p.getStatus(), p.getNgoConfirmedAt(), p.getDonorConfirmedAt()
            );
        }
    }

    public record RequestView(
        Long id,
        Long donationId,
        String foodName,
        FoodCategory foodCategory,
        String unit,
        Long donorId,
        String donorOrganization,
        Long ngoId,
        String ngoOrganization,
        String ngoPhone,
        String ngoCity,
        Integer requestedQuantity,
        String expectedPickupTime,
        Integer peopleToServe,
        String message,
        RequestStatus status,
        String rejectionReason,
        PickupView pickup,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
    ) {
        public static RequestView from(DonationRequest r) {
            return new RequestView(
                r.getId(), r.getDonation().getId(), r.getDonation().getFoodName(),
                r.getDonation().getCategory(), r.getDonation().getUnit(),
                r.getDonation().getDonor().getId(), r.getDonation().getDonor().getOrganizationName(),
                r.getNgo().getId(), r.getNgo().getOrganizationName(), r.getNgo().getPhone(), r.getNgo().getCity(),
                r.getRequestedQuantity(), r.getExpectedPickupTime(), r.getPeopleToServe(),
                r.getMessage(), r.getStatus(), r.getRejectionReason(),
                PickupView.from(r.getPickupSchedule()), r.getCreatedAt(), r.getUpdatedAt()
            );
        }
    }

    public record VerifyNgoBody(@NotNull VerificationStatus status, String notes) {}

    public record ModerateDonationBody(@NotBlank String action, String reason) {}

    public record NotificationView(
        Long id,
        String title,
        String message,
        NotificationType type,
        Boolean read,
        LocalDateTime createdAt
    ) {
        public static NotificationView from(Notification n) {
            return new NotificationView(
                n.getId(), n.getTitle(), n.getMessage(), n.getType(),
                n.getReadStatus(), n.getCreatedAt()
            );
        }
    }

    public record PlatformStatsView(
        long registeredDonors,
        long registeredNgos,
        long pendingNgos,
        long totalDonations,
        long activeDonations,
        long completedDonations,
        long expiredDonations,
        long totalServingsRescued,
        List<Map<String, Object>> categoryBreakdown
    ) {}
}
