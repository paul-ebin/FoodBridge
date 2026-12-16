package com.foodbridge.repository;

import com.foodbridge.model.DonationRequest;
import com.foodbridge.model.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface DonationRequestRepository extends JpaRepository<DonationRequest, Long> {

    @Query("""
        SELECT r FROM DonationRequest r
        JOIN FETCH r.donation d
        JOIN FETCH d.donor
        JOIN FETCH r.ngo
        LEFT JOIN FETCH r.pickupSchedule
        WHERE d.donor.id = :donorId
        ORDER BY r.createdAt DESC
        """)
    List<DonationRequest> findByDonorId(@Param("donorId") Long donorId);

    @Query("""
        SELECT r FROM DonationRequest r
        JOIN FETCH r.donation d
        JOIN FETCH d.donor
        JOIN FETCH r.ngo
        LEFT JOIN FETCH r.pickupSchedule
        WHERE r.ngo.id = :ngoId
        ORDER BY r.createdAt DESC
        """)
    List<DonationRequest> findByNgoId(@Param("ngoId") Long ngoId);

    @Query("""
        SELECT r FROM DonationRequest r
        JOIN FETCH r.donation d
        JOIN FETCH d.donor
        JOIN FETCH r.ngo
        LEFT JOIN FETCH r.pickupSchedule
        ORDER BY r.createdAt DESC
        """)
    List<DonationRequest> findAllDetailed();

    @Query("""
        SELECT r FROM DonationRequest r
        JOIN FETCH r.donation d
        JOIN FETCH d.donor
        JOIN FETCH r.ngo
        LEFT JOIN FETCH r.pickupSchedule
        WHERE r.id = :id
        """)
    Optional<DonationRequest> findDetailedById(@Param("id") Long id);

    List<DonationRequest> findByDonationId(Long donationId);
    long countByStatus(RequestStatus status);
}
