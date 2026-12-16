package com.foodbridge.service;

import com.foodbridge.model.*;
import com.foodbridge.model.enums.*;
import com.foodbridge.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final FoodDonationRepository donationRepository;
    private final DonationRequestRepository requestRepository;
    private final PickupScheduleRepository pickupRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            FoodDonationRepository donationRepository,
            DonationRequestRepository requestRepository,
            PickupScheduleRepository pickupRepository,
            NotificationRepository notificationRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.donationRepository = donationRepository;
        this.requestRepository = requestRepository;
        this.pickupRepository = pickupRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }

        String defaultHash = passwordEncoder.encode("password123");

        User donor1 = new User();
        donor1.setFullName("Lakshmi Narayanan");
        donor1.setEmail("donor@foodbridge.org");
        donor1.setPhone("+91 98422 41108");
        donor1.setPasswordHash(defaultHash);
        donor1.setRole(Role.DONOR);
        donor1.setOrganizationName("Annapoorna Grand Kitchen");
        donor1.setOrganizationType("Restaurant");
        donor1.setAddress("42 Omalur Main Road, Five Roads");
        donor1.setCity("Salem");
        donor1.setVerificationStatus(VerificationStatus.APPROVED);
        donor1 = userRepository.save(donor1);

        User donor2 = new User();
        donor2.setFullName("Karthik Subramanian");
        donor2.setEmail("hall@foodbridge.org");
        donor2.setPhone("+91 94431 77290");
        donor2.setPasswordHash(defaultHash);
        donor2.setRole(Role.DONOR);
        donor2.setOrganizationName("Sri Lakshmi Marriage Hall");
        donor2.setOrganizationType("Marriage Hall");
        donor2.setAddress("118 Junction Main Road, Fairlands");
        donor2.setCity("Salem");
        donor2.setVerificationStatus(VerificationStatus.APPROVED);
        donor2 = userRepository.save(donor2);

        User ngoApproved = new User();
        ngoApproved.setFullName("Meenakshi Sundaram");
        ngoApproved.setEmail("ngo@foodbridge.org");
        ngoApproved.setPhone("+91 97894 55310");
        ngoApproved.setPasswordHash(defaultHash);
        ngoApproved.setRole(Role.NGO);
        ngoApproved.setOrganizationName("Hope Harbor Trust");
        ngoApproved.setOrganizationType("Community Shelter & Kitchen");
        ngoApproved.setAddress("27 Hasthampatti Cross Street");
        ngoApproved.setCity("Salem");
        ngoApproved.setRegistrationDocNumber("TN-NGO-2021-4812");
        ngoApproved.setVerificationStatus(VerificationStatus.APPROVED);
        ngoApproved.setVerificationNotes("80G & Trust Deed verified.");
        ngoApproved = userRepository.save(ngoApproved);

        User ngoPending = new User();
        ngoPending.setFullName("Arjun Raghavan");
        ngoPending.setEmail("pending@foodbridge.org");
        ngoPending.setPhone("+91 96009 84211");
        ngoPending.setPasswordHash(defaultHash);
        ngoPending.setRole(Role.NGO);
        ngoPending.setOrganizationName("Grace Meals Foundation");
        ngoPending.setOrganizationType("Orphanage & Outreach");
        ngoPending.setAddress("9 Perundurai Road, Sampath Nagar");
        ngoPending.setCity("Erode");
        ngoPending.setRegistrationDocNumber("TN-NGO-2024-9034");
        ngoPending.setVerificationStatus(VerificationStatus.PENDING);
        ngoPending.setVerificationNotes("Awaiting admin review.");
        ngoPending = userRepository.save(ngoPending);

        User admin = new User();
        admin.setFullName("Priya Dharshini");
        admin.setEmail("admin@foodbridge.org");
        admin.setPhone("+91 94421 10099");
        admin.setPasswordHash(defaultHash);
        admin.setRole(Role.ADMIN);
        admin.setOrganizationName("FoodBridge Operations");
        admin.setOrganizationType("Platform Governance");
        admin.setAddress("Central Stewardship Desk");
        admin.setCity("Salem");
        admin.setVerificationStatus(VerificationStatus.APPROVED);
        admin = userRepository.save(admin);

        FoodDonation d1 = new FoodDonation();
        d1.setDonor(donor1);
        d1.setFoodName("Vegetable Rice");
        d1.setCategory(FoodCategory.COOKED_FOOD);
        d1.setDietaryType("Vegetarian");
        d1.setTotalQuantity(40);
        d1.setRemainingQuantity(40);
        d1.setUnit("servings");
        d1.setPreparationTime(LocalDateTime.now().minusHours(1));
        d1.setPickupDeadline(LocalDateTime.now().plusHours(4));
        d1.setStorageConditions(StorageCondition.HOT_HOLDING);
        d1.setAllergens("Contains peanuts");
        d1.setPickupAddress("42 Omalur Main Road, Five Roads");
        d1.setCity("Salem");
        d1.setContactPhone(donor1.getPhone());
        d1.setNotes("Packed in stainless trays. Bring insulated containers.");
        d1.setStatus(DonationStatus.AVAILABLE);
        d1 = donationRepository.save(d1);

        FoodDonation d2 = new FoodDonation();
        d2.setDonor(donor2);
        d2.setFoodName("Wedding Banquet Surplus — Dal, Basmati Rice & Vegetables");
        d2.setCategory(FoodCategory.COOKED_FOOD);
        d2.setDietaryType("Vegan");
        d2.setTotalQuantity(150);
        d2.setRemainingQuantity(50);
        d2.setUnit("servings");
        d2.setPreparationTime(LocalDateTime.now().minusHours(2));
        d2.setPickupDeadline(LocalDateTime.now().plusHours(5));
        d2.setStorageConditions(StorageCondition.HOT_HOLDING);
        d2.setAllergens("None Declared");
        d2.setPickupAddress("118 Junction Main Road, Fairlands (Service Gate B)");
        d2.setCity("Salem");
        d2.setContactPhone(donor2.getPhone());
        d2.setNotes("Untouched backup cambros from 500-guest reception.");
        d2.setStatus(DonationStatus.PARTIALLY_RESERVED);
        d2 = donationRepository.save(d2);

        DonationRequest reqApproved = new DonationRequest();
        reqApproved.setDonation(d2);
        reqApproved.setNgo(ngoApproved);
        reqApproved.setRequestedQuantity(100);
        reqApproved.setExpectedPickupTime("Today, 07:30 PM");
        reqApproved.setPeopleToServe(100);
        reqApproved.setMessage("Community van arriving at Service Gate B.");
        reqApproved.setStatus(RequestStatus.APPROVED);
        reqApproved = requestRepository.save(reqApproved);

        PickupSchedule schedule = new PickupSchedule();
        schedule.setRequest(reqApproved);
        schedule.setScheduledDate(LocalDate.now().toString());
        schedule.setScheduledTime("07:30 PM");
        schedule.setPickupLocation(d2.getPickupAddress() + ", " + d2.getCity());
        schedule.setDonorContact(donor2.getPhone());
        schedule.setNgoContact(ngoApproved.getPhone());
        schedule.setPickupCode("FB-8421");
        schedule.setStatus(PickupStatus.SCHEDULED);
        pickupRepository.save(schedule);

        Notification adminAlert = new Notification();
        adminAlert.setRecipient(admin);
        adminAlert.setTitle("NGO Verification Pending");
        adminAlert.setMessage("Grace Meals Foundation (Erode) submitted registration document TN-NGO-2024-9034.");
        adminAlert.setType(NotificationType.VERIFICATION_UPDATE);
        notificationRepository.save(adminAlert);
    }
}
