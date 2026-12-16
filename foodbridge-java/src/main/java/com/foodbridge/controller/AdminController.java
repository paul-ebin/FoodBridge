package com.foodbridge.controller;

import com.foodbridge.dto.ApiDtos.*;
import com.foodbridge.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/stats")
    public PlatformStatsView getStats() {
        return adminService.getStats();
    }

    @GetMapping("/ngos")
    public List<UserView> getNgos() {
        return adminService.getAllNgos();
    }

    @PostMapping("/ngos/{id}/verify")
    public UserView verifyNgo(
            @PathVariable Long id,
            @Valid @RequestBody VerifyNgoBody body) {
        return adminService.verifyNgo(id, body);
    }

    @GetMapping("/users")
    public List<UserView> getUsers() {
        return adminService.getAllManagedUsers();
    }

    @PostMapping("/users/{id}/toggle-suspension")
    public UserView toggleSuspension(@PathVariable Long id) {
        return adminService.toggleAccountSuspension(id);
    }

    @GetMapping("/donations")
    public List<DonationView> getDonations() {
        return adminService.getAllDonations();
    }

    @PostMapping("/donations/{id}/moderate")
    public DonationView moderateDonation(
            @PathVariable Long id,
            @Valid @RequestBody ModerateDonationBody body) {
        return adminService.moderateDonation(id, body);
    }

    @GetMapping("/requests")
    public List<RequestView> getRequests() {
        return adminService.getAllRequests();
    }
}
