package com.foodbridge.controller;

import com.foodbridge.dto.ApiDtos.*;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/auth/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/profile")
    public UserView getProfile(Authentication auth) {
        User user = authService.getByEmail(auth.getName());
        return UserView.from(user);
    }

    @PutMapping("/profile")
    public UserView updateProfile(
            Authentication auth,
            @Valid @RequestBody UpdateProfileRequest request) {
        User user = authService.getByEmail(auth.getName());
        return authService.updateProfile(user, request);
    }
}
