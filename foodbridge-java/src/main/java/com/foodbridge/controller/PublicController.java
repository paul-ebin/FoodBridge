package com.foodbridge.controller;

import com.foodbridge.dto.ApiDtos.DonationView;
import com.foodbridge.dto.ApiDtos.PlatformStatsView;
import com.foodbridge.service.AdminService;
import com.foodbridge.service.DonationService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final DonationService donationService;
    private final AdminService adminService;

    public PublicController(DonationService donationService, AdminService adminService) {
        this.donationService = donationService;
        this.adminService = adminService;
    }

    @GetMapping("/surplus")
    public List<DonationView> getPublicSurplus() {
        return donationService.searchAvailableDonations(null, null, null, null);
    }

    @GetMapping("/stats")
    public PlatformStatsView getPublicStats() {
        return adminService.getStats();
    }
}
