package com.foodbridge.service;

import com.foodbridge.dto.ApiDtos.*;
import com.foodbridge.exception.ApiException;
import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.User;
import com.foodbridge.model.enums.*;
import com.foodbridge.repository.DonationRequestRepository;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final FoodDonationRepository donationRepository;
    private final DonationRequestRepository requestRepository;
    private final NotificationService notificationService;

    public AdminService(
            UserRepository userRepository,
            FoodDonationRepository donationRepository,
            DonationRequestRepository requestRepository,
            NotificationService notificationService) {
        this.userRepository = userRepository;
        this.donationRepository = donationRepository;
        this.requestRepository = requestRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public PlatformStatsView getStats() {
        List<FoodDonation> allDonations = donationRepository.findAllWithDonorOrderByCreatedAtDesc();
        List<DonationRequest> allRequests = requestRepository.findAllDetailed();

        long donors = userRepository.countByRole(Role.DONOR);
        long ngos = userRepository.countByRole(Role.NGO);
        long pendingNgos = userRepository.countByRoleAndVerificationStatus(Role.NGO, VerificationStatus.PENDING);
        long active = allDonations.stream()
                .filter(d -> d.getStatus() == DonationStatus.AVAILABLE || d.getStatus() == DonationStatus.PARTIALLY_RESERVED)
                .count();
        long completed = donationRepository.countByStatus(DonationStatus.COMPLETED);
        long expired = donationRepository.countByStatus(DonationStatus.EXPIRED);
        long rescued = allRequests.stream()
                .filter(r -> r.getStatus() == RequestStatus.COMPLETED)
                .mapToLong(DonationRequest::getRequestedQuantity)
                .sum();

        List<Map<String, Object>> breakdown = allDonations.stream()
                .collect(Collectors.groupingBy(d -> d.getCategory().name()))
                .entrySet()
                .stream()
                .map(entry -> Map.<String, Object>of(
                        "category", entry.getKey(),
                        "batches", entry.getValue().size(),
                        "totalUnits", entry.getValue().stream().mapToInt(FoodDonation::getTotalQuantity).sum(),
                        "remainingUnits", entry.getValue().stream().mapToInt(FoodDonation::getRemainingQuantity).sum()
                ))
                .toList();

        return new PlatformStatsView(
                donors, ngos, pendingNgos, allDonations.size(),
                active, completed, expired, rescued, breakdown
        );
    }

    @Transactional(readOnly = true)
    public List<UserView> getAllNgos() {
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.NGO)
                .stream().map(UserView::from).toList();
    }

    @Transactional(readOnly = true)
    public List<UserView> getAllManagedUsers() {
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() != Role.ADMIN)
                .map(UserView::from)
                .toList();
    }

    @Transactional
    public UserView verifyNgo(Long ngoId, VerifyNgoBody body) {
        User ngo = userRepository.findById(ngoId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NGO account not found."));
        if (ngo.getRole() != Role.NGO) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User is not an NGO account.");
        }
        ngo.setVerificationStatus(body.status());
        if (body.notes() != null && !body.notes().isBlank()) {
            ngo.setVerificationNotes(body.notes().trim());
        }
        User saved = userRepository.save(ngo);

        notificationService.notify(
                saved,
                body.status() == VerificationStatus.APPROVED
                        ? "Organization Verification Approved"
                        : "Organization Verification Rejected",
                body.status() == VerificationStatus.APPROVED
                        ? "Your NGO credentials have been verified. You can now submit pickup requests."
                        : "Your NGO verification was declined. " + (body.notes() != null ? body.notes() : ""),
                NotificationType.VERIFICATION_UPDATE
        );

        return UserView.from(saved);
    }

    @Transactional
    public UserView toggleAccountSuspension(Long userId) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found."));
        if (target.getRole() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Admin accounts cannot be suspended.");
        }
        target.setAccountStatus(
                target.getAccountStatus() == AccountStatus.ACTIVE
                        ? AccountStatus.SUSPENDED
                        : AccountStatus.ACTIVE
        );
        return UserView.from(userRepository.save(target));
    }

    @Transactional(readOnly = true)
    public List<DonationView> getAllDonations() {
        return donationRepository.findAllWithDonorOrderByCreatedAtDesc()
                .stream().map(DonationView::from).toList();
    }

    @Transactional(readOnly = true)
    public List<RequestView> getAllRequests() {
        return requestRepository.findAllDetailed()
                .stream().map(RequestView::from).toList();
    }

    @Transactional
    public DonationView moderateDonation(Long donationId, ModerateDonationBody body) {
        FoodDonation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Donation not found."));

        switch (body.action().toUpperCase()) {
            case "FLAG" -> {
                donation.setStatus(DonationStatus.FLAGGED);
                donation.setFlaggedReason(body.reason() != null ? body.reason().trim() : "Flagged by Admin.");
                notificationService.notify(
                        donation.getDonor(),
                        "Donation Listing Flagged",
                        "Listing \"" + donation.getFoodName() + "\" was flagged: " + donation.getFlaggedReason(),
                        NotificationType.MODERATION
                );
            }
            case "RESTORE" -> {
                donation.setFlaggedReason(null);
                donation.setStatus(
                        donation.getRemainingQuantity() < donation.getTotalQuantity()
                                ? DonationStatus.PARTIALLY_RESERVED
                                : DonationStatus.AVAILABLE
                );
            }
            case "EXPIRE" -> donation.setStatus(DonationStatus.EXPIRED);
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported moderation action.");
        }

        return DonationView.from(donationRepository.save(donation));
    }
}
