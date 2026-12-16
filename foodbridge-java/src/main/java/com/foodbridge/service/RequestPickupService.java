package com.foodbridge.service;

import com.foodbridge.dto.ApiDtos.RequestView;
import com.foodbridge.dto.ApiDtos.SubmitRequestBody;
import com.foodbridge.exception.ApiException;
import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.PickupSchedule;
import com.foodbridge.model.User;
import com.foodbridge.model.enums.*;
import com.foodbridge.repository.DonationRequestRepository;
import com.foodbridge.repository.FoodDonationRepository;
import com.foodbridge.repository.PickupScheduleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class RequestPickupService {

    private final DonationRequestRepository requestRepository;
    private final FoodDonationRepository donationRepository;
    private final PickupScheduleRepository pickupRepository;
    private final NotificationService notificationService;

    public RequestPickupService(
            DonationRequestRepository requestRepository,
            FoodDonationRepository donationRepository,
            PickupScheduleRepository pickupRepository,
            NotificationService notificationService) {
        this.requestRepository = requestRepository;
        this.donationRepository = donationRepository;
        this.pickupRepository = pickupRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public RequestView submitRequest(User ngo, SubmitRequestBody body) {
        if (ngo.getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Only admin-approved NGOs can submit food pickup requests.");
        }

        FoodDonation donation = donationRepository.findById(body.donationId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Donation listing not found."));

        if (donation.getStatus() != DonationStatus.AVAILABLE
                && donation.getStatus() != DonationStatus.PARTIALLY_RESERVED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This donation is no longer available.");
        }

        if (body.requestedQuantity() > donation.getRemainingQuantity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Requested quantity exceeds remaining available amount (" + donation.getRemainingQuantity() + ").");
        }

        DonationRequest req = new DonationRequest();
        req.setDonation(donation);
        req.setNgo(ngo);
        req.setRequestedQuantity(body.requestedQuantity());
        req.setExpectedPickupTime(body.expectedPickupTime().trim());
        req.setPeopleToServe(body.peopleToServe());
        req.setMessage(body.message() != null ? body.message().trim() : "");
        req.setStatus(RequestStatus.PENDING);

        DonationRequest saved = requestRepository.save(req);

        notificationService.notify(
                donation.getDonor(),
                "New Food Donation Request",
                "You have received a new food donation request from " + ngo.getOrganizationName()
                        + " (" + body.requestedQuantity() + " " + donation.getUnit() + ").",
                NotificationType.REQUEST_RECEIVED
        );

        return RequestView.from(requestRepository.findDetailedById(saved.getId()).orElse(saved));
    }

    @Transactional(readOnly = true)
    public List<RequestView> getDonorRequests(Long donorId) {
        return requestRepository.findByDonorId(donorId).stream().map(RequestView::from).toList();
    }

    @Transactional(readOnly = true)
    public List<RequestView> getNgoRequests(Long ngoId) {
        return requestRepository.findByNgoId(ngoId).stream().map(RequestView::from).toList();
    }

    @Transactional
    public RequestView approveRequest(Long requestId, User donor) {
        DonationRequest req = requestRepository.findDetailedById(requestId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Donation request not found."));

        if (!req.getDonation().getDonor().getId().equals(donor.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only approve requests for your own listings.");
        }
        if (req.getStatus() != RequestStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only pending requests can be approved.");
        }

        FoodDonation donation = req.getDonation();
        if (req.getRequestedQuantity() > donation.getRemainingQuantity()) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Insufficient remaining quantity (" + donation.getRemainingQuantity() + " left).");
        }

        int nextRemaining = donation.getRemainingQuantity() - req.getRequestedQuantity();
        donation.setRemainingQuantity(nextRemaining);
        donation.setStatus(nextRemaining == 0 ? DonationStatus.RESERVED : DonationStatus.PARTIALLY_RESERVED);
        donationRepository.save(donation);

        req.setStatus(RequestStatus.APPROVED);
        req.setUpdatedAt(LocalDateTime.now());
        requestRepository.save(req);

        String pickupCode = "FB-" + ThreadLocalRandom.current().nextInt(1000, 10000);
        PickupSchedule schedule = new PickupSchedule();
        schedule.setRequest(req);
        schedule.setScheduledDate(LocalDate.now().toString());
        schedule.setScheduledTime(req.getExpectedPickupTime());
        schedule.setPickupLocation(donation.getPickupAddress() + ", " + donation.getCity());
        schedule.setDonorContact(donation.getContactPhone());
        schedule.setNgoContact(req.getNgo().getPhone());
        schedule.setPickupCode(pickupCode);
        schedule.setStatus(PickupStatus.SCHEDULED);
        pickupRepository.save(schedule);

        notificationService.notify(
                req.getNgo(),
                "Pickup Approved — Code " + pickupCode,
                donor.getOrganizationName() + " approved " + req.getRequestedQuantity() + " "
                        + donation.getUnit() + " of " + donation.getFoodName() + ".",
                NotificationType.REQUEST_APPROVED
        );

        return RequestView.from(requestRepository.findDetailedById(requestId).orElse(req));
    }

    @Transactional
    public RequestView rejectRequest(Long requestId, User donor, String reason) {
        DonationRequest req = requestRepository.findDetailedById(requestId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Donation request not found."));

        if (!req.getDonation().getDonor().getId().equals(donor.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only reject requests for your own listings.");
        }
        if (req.getStatus() != RequestStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only pending requests can be rejected.");
        }

        req.setStatus(RequestStatus.REJECTED);
        req.setRejectionReason(reason != null && !reason.isBlank() ? reason.trim() : "Unavailable for requested pickup slot.");
        req.setUpdatedAt(LocalDateTime.now());
        requestRepository.save(req);

        notificationService.notify(
                req.getNgo(),
                "Donation Request Declined",
                donor.getOrganizationName() + " declined your request for " + req.getDonation().getFoodName() + ".",
                NotificationType.REQUEST_REJECTED
        );

        return RequestView.from(requestRepository.findDetailedById(requestId).orElse(req));
    }

    @Transactional
    public RequestView advancePickupStatus(Long requestId, PickupStatus nextStatus, User actor) {
        DonationRequest req = requestRepository.findDetailedById(requestId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Donation request not found."));

        boolean isDonor = req.getDonation().getDonor().getId().equals(actor.getId());
        boolean isNgo = req.getNgo().getId().equals(actor.getId());
        if (!isDonor && !isNgo) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not authorized to update this pickup.");
        }

        PickupSchedule pickup = req.getPickupSchedule();
        if (pickup == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pickup has not been scheduled yet.");
        }

        pickup.setStatus(nextStatus);
        if (nextStatus == PickupStatus.COLLECTED) {
            if (isNgo) pickup.setNgoConfirmedAt(LocalDateTime.now());
            if (isDonor) pickup.setDonorConfirmedAt(LocalDateTime.now());
            req.setStatus(RequestStatus.COMPLETED);
            req.setUpdatedAt(LocalDateTime.now());

            FoodDonation donation = req.getDonation();
            boolean anyOtherActive = requestRepository.findByDonationId(donation.getId()).stream()
                    .anyMatch(other -> !other.getId().equals(req.getId()) && other.getStatus() == RequestStatus.APPROVED);
            if (donation.getRemainingQuantity() == 0 && !anyOtherActive) {
                donation.setStatus(DonationStatus.COMPLETED);
                donationRepository.save(donation);
            }
        }

        pickupRepository.save(pickup);
        requestRepository.save(req);

        User recipient = isNgo ? req.getDonation().getDonor() : req.getNgo();
        notificationService.notify(
                recipient,
                "Pickup Updated: " + nextStatus.name(),
                actor.getOrganizationName() + " updated pickup " + pickup.getPickupCode()
                        + " to " + nextStatus.name() + ".",
                NotificationType.PICKUP_UPDATE
        );

        return RequestView.from(requestRepository.findDetailedById(requestId).orElse(req));
    }
}
