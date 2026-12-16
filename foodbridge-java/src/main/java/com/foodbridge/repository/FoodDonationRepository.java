package com.foodbridge.repository;

import com.foodbridge.model.FoodDonation;
import com.foodbridge.model.enums.DonationStatus;
import com.foodbridge.model.enums.FoodCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface FoodDonationRepository extends JpaRepository<FoodDonation, Long> {

    @Query("SELECT d FROM FoodDonation d JOIN FETCH d.donor WHERE d.donor.id = :donorId ORDER BY d.createdAt DESC")
    List<FoodDonation> findByDonorIdWithDonor(@Param("donorId") Long donorId);

    @Query("SELECT d FROM FoodDonation d JOIN FETCH d.donor ORDER BY d.createdAt DESC")
    List<FoodDonation> findAllWithDonorOrderByCreatedAtDesc();

    @Query("""
        SELECT d FROM FoodDonation d JOIN FETCH d.donor
        WHERE d.status IN :statuses
          AND d.remainingQuantity > 0
          AND (:city IS NULL OR LOWER(d.city) = LOWER(:city))
          AND (:category IS NULL OR d.category = :category)
          AND (:minQty IS NULL OR d.remainingQuantity >= :minQty)
          AND (:search IS NULL OR LOWER(d.foodName) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(d.city) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(d.donor.organizationName) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY d.pickupDeadline ASC
        """)
    List<FoodDonation> searchAvailableDonations(
        @Param("statuses") List<DonationStatus> statuses,
        @Param("city") String city,
        @Param("category") FoodCategory category,
        @Param("minQty") Integer minQty,
        @Param("search") String search
    );

    List<FoodDonation> findByStatusInAndPickupDeadlineBefore(
        List<DonationStatus> statuses,
        LocalDateTime now
    );

    long countByStatus(DonationStatus status);
}
