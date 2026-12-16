package com.foodbridge.service;

import com.foodbridge.dto.ApiDtos.*;
import com.foodbridge.exception.ApiException;
import com.foodbridge.model.User;
import com.foodbridge.model.enums.AccountStatus;
import com.foodbridge.model.enums.NotificationType;
import com.foodbridge.model.enums.Role;
import com.foodbridge.model.enums.VerificationStatus;
import com.foodbridge.repository.UserRepository;
import com.foodbridge.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final NotificationService notificationService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            AuthenticationManager authenticationManager,
            NotificationService notificationService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.authenticationManager = authenticationManager;
        this.notificationService = notificationService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (req.role() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Admin accounts cannot be self-registered.");
        }
        if (userRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }
        if (req.role() == Role.NGO && (req.registrationDocNumber() == null || req.registrationDocNumber().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NGO registration document number is required.");
        }

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPhone(req.phone().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(req.role());
        user.setOrganizationName(req.organizationName().trim());
        user.setOrganizationType(req.organizationType().trim());
        user.setAddress(req.address().trim());
        user.setCity(req.city().trim());
        user.setAccountStatus(AccountStatus.ACTIVE);

        if (req.role() == Role.NGO) {
            user.setRegistrationDocNumber(req.registrationDocNumber().trim());
            user.setVerificationStatus(VerificationStatus.PENDING);
            user.setVerificationNotes("Submitted for administrator verification.");
        } else {
            user.setVerificationStatus(VerificationStatus.APPROVED);
        }

        User saved = userRepository.save(user);

        if (saved.getRole() == Role.NGO) {
            userRepository.findByRoleOrderByCreatedAtDesc(Role.ADMIN).forEach(admin ->
                notificationService.notify(
                    admin,
                    "New NGO Registration Pending",
                    saved.getOrganizationName() + " (" + saved.getCity() + ") submitted verification details.",
                    NotificationType.VERIFICATION_UPDATE
                )
            );
        }

        String token = jwtUtil.generateToken(saved.getId(), saved.getEmail(), saved.getRole().name());
        return new AuthResponse(token, UserView.from(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email address or password."));

        if (user.getAccountStatus() == AccountStatus.SUSPENDED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "This account has been suspended by an administrator.");
        }

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getEmail(), req.password())
        );

        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return new AuthResponse(token, UserView.from(user));
    }

    @Transactional(readOnly = true)
    public User getByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Authenticated user not found."));
    }

    @Transactional
    public UserView updateProfile(User user, UpdateProfileRequest req) {
        user.setFullName(req.fullName().trim());
        user.setPhone(req.phone().trim());
        user.setOrganizationName(req.organizationName().trim());
        user.setOrganizationType(req.organizationType().trim());
        user.setAddress(req.address().trim());
        user.setCity(req.city().trim());
        return UserView.from(userRepository.save(user));
    }
}
