package com.foodbridge.service;

import com.foodbridge.dto.ApiDtos.CreateDonationRequest;
import com.foodbridge.dto.ApiDtos.DonationView;
import com.foodbridge.exception.ApiException;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.User;
import com.foodbridge.model.enums.DonationStatus;
import com.foodbridge.model.enums.FoodCategory;
import com.foodbridge.repository.FoodDonationRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class DonationService {

    private final FoodDonationRepository donationRepository;
    private final Path uploadDir;

    public DonationService(
            FoodDonationRepository donationRepository,
            @Value("${foodbridge.upload.dir:uploads}") String uploadDir) {
        this.donationRepository = donationRepository;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional
    public DonationView createDonation(User donor, CreateDonationRequest req) {
        if (!req.pickupDeadline().isAfter(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pickup deadline must be in the future.");
        }

        FoodDonation d = new FoodDonation();
        d.setDonor(donor);
        d.setFoodName(req.foodName().trim());
        d.setCategory(req.category());
        d.setDietaryType(req.dietaryType().trim());
        d.setTotalQuantity(req.totalQuantity());
        d.setRemainingQuantity(req.totalQuantity());
        d.setUnit(req.unit().trim());
        d.setPreparationTime(req.preparationTime());
        d.setPickupDeadline(req.pickupDeadline());
        d.setStorageConditions(req.storageConditions());
        d.setAllergens(req.allergens().trim());
        d.setSafetyChecklistConfirmed(Boolean.TRUE);
        d.setPickupAddress(req.pickupAddress().trim());
        d.setCity(req.city().trim());
        d.setContactPhone(req.contactPhone().trim());
        d.setNotes(req.notes() != null ? req.notes().trim() : "");
        d.setImageUrl(req.imageUrl());
        d.setStatus(DonationStatus.AVAILABLE);

        return DonationView.from(donationRepository.save(d));
    }

    @Transactional(readOnly = true)
    public List<DonationView> getDonorDonations(Long donorId) {
        return donationRepository.findByDonorIdWithDonor(donorId)
                .stream()
                .map(DonationView::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DonationView> searchAvailableDonations(
            String city, FoodCategory category, Integer minQty, String search) {
        String normalizedCity = (city == null || city.isBlank() || city.equalsIgnoreCase("All")) ? null : city.trim();
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        return donationRepository.searchAvailableDonations(
                        List.of(DonationStatus.AVAILABLE, DonationStatus.PARTIALLY_RESERVED),
                        normalizedCity,
                        category,
                        minQty,
                        normalizedSearch
                )
                .stream()
                .map(DonationView::from)
                .toList();
    }

    public String storeUploadedImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Image file is empty.");
        }
        try {
            Files.createDirectories(uploadDir);
            String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "food.jpg";
            String ext = original.contains(".") ? original.substring(original.lastIndexOf('.')) : ".jpg";
            String filename = UUID.randomUUID() + ext;
            Path destination = uploadDir.resolve(filename);
            file.transferTo(destination);
            return "/uploads/" + filename;
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save uploaded image.");
        }
    }

    @Scheduled(fixedRate = 300000)
    @Transactional
    public void markExpiredListings() {
        List<FoodDonation> expired = donationRepository.findByStatusInAndPickupDeadlineBefore(
                List.of(DonationStatus.AVAILABLE, DonationStatus.PARTIALLY_RESERVED),
                LocalDateTime.now()
        );
        if (!expired.isEmpty()) {
            expired.forEach(d -> d.setStatus(DonationStatus.EXPIRED));
            donationRepository.saveAll(expired);
        }
    }
}
