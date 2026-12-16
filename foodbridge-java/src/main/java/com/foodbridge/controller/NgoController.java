package com.foodbridge.controller;

import com.foodbridge.dto.ApiDtos.*;
import com.foodbridge.model.User;
import com.foodbridge.model.enums.FoodCategory;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.DonationService;
import com.foodbridge.service.RequestPickupService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/ngo")
public class NgoController {

    private final AuthService authService;
    private final DonationService donationService;
    private final RequestPickupService requestPickupService;

    public NgoController(
            AuthService authService,
            DonationService donationService,
            RequestPickupService requestPickupService) {
        this.authService = authService;
        this.donationService = donationService;
        this.requestPickupService = requestPickupService;
    }

    @GetMapping("/donations")
    public List<DonationView> browseDonations(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) FoodCategory category,
            @RequestParam(required = false) Integer minQty,
            @RequestParam(required = false) String search) {
        return donationService.searchAvailableDonations(city, category, minQty, search);
    }

    @PostMapping("/requests")
    public RequestView submitRequest(
            Authentication auth,
            @Valid @RequestBody SubmitRequestBody body) {
        User ngo = authService.getByEmail(auth.getName());
        return requestPickupService.submitRequest(ngo, body);
    }

    @GetMapping("/requests")
    public List<RequestView> myRequests(Authentication auth) {
        User ngo = authService.getByEmail(auth.getName());
        return requestPickupService.getNgoRequests(ngo.getId());
    }

    @PostMapping("/pickups/{requestId}/status")
    public RequestView updatePickupStatus(
            @PathVariable Long requestId,
            @Valid @RequestBody UpdatePickupStatusBody body,
            Authentication auth) {
        User ngo = authService.getByEmail(auth.getName());
        return requestPickupService.advancePickupStatus(requestId, body.status(), ngo);
    }
}
