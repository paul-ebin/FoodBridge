package com.foodbridge.controller;

import com.foodbridge.dto.ApiDtos.*;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.DonationService;
import com.foodbridge.service.RequestPickupService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/donor")
public class DonorController {

    private final AuthService authService;
    private final DonationService donationService;
    private final RequestPickupService requestPickupService;

    public DonorController(
            AuthService authService,
            DonationService donationService,
            RequestPickupService requestPickupService) {
        this.authService = authService;
        this.donationService = donationService;
        this.requestPickupService = requestPickupService;
    }

    @GetMapping("/donations")
    public List<DonationView> myDonations(Authentication auth) {
        User donor = authService.getByEmail(auth.getName());
        return donationService.getDonorDonations(donor.getId());
    }

    @PostMapping("/donations")
    public DonationView createDonation(
            Authentication auth,
            @Valid @RequestBody CreateDonationRequest request) {
        User donor = authService.getByEmail(auth.getName());
        return donationService.createDonation(donor, request);
    }

    @PostMapping("/uploads")
    public Map<String, String> uploadFoodImage(@RequestParam("file") MultipartFile file) {
        String url = donationService.storeUploadedImage(file);
        return Map.of("imageUrl", url);
    }

    @GetMapping("/requests")
    public List<RequestView> incomingRequests(Authentication auth) {
        User donor = authService.getByEmail(auth.getName());
        return requestPickupService.getDonorRequests(donor.getId());
    }

    @PostMapping("/requests/{id}/approve")
    public RequestView approveRequest(@PathVariable Long id, Authentication auth) {
        User donor = authService.getByEmail(auth.getName());
        return requestPickupService.approveRequest(id, donor);
    }

    @PostMapping("/requests/{id}/reject")
    public RequestView rejectRequest(
            @PathVariable Long id,
            @RequestBody(required = false) RejectRequestBody body,
            Authentication auth) {
        User donor = authService.getByEmail(auth.getName());
        return requestPickupService.rejectRequest(id, donor, body != null ? body.rejectionReason() : null);
    }

    @PostMapping("/pickups/{requestId}/status")
    public RequestView updatePickupStatus(
            @PathVariable Long requestId,
            @Valid @RequestBody UpdatePickupStatusBody body,
            Authentication auth) {
        User donor = authService.getByEmail(auth.getName());
        return requestPickupService.advancePickupStatus(requestId, body.status(), donor);
    }
}
