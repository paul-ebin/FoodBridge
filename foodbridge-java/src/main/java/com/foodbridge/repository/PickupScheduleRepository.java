package com.foodbridge.repository;

import com.foodbridge.model.PickupSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PickupScheduleRepository extends JpaRepository<PickupSchedule, Long> {
    Optional<PickupSchedule> findByRequestId(Long requestId);
}
