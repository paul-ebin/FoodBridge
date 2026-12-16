package com.foodbridge.repository;

import com.foodbridge.model.User;
import com.foodbridge.model.enums.Role;
import com.foodbridge.model.enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<User> findByRoleOrderByCreatedAtDesc(Role role);
    List<User> findByRoleAndVerificationStatusOrderByCreatedAtDesc(Role role, VerificationStatus status);
    long countByRole(Role role);
    long countByRoleAndVerificationStatus(Role role, VerificationStatus status);
}
