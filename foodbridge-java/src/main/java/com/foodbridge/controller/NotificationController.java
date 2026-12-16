package com.foodbridge.controller;

import com.foodbridge.dto.ApiDtos.NotificationView;
import com.foodbridge.model.User;
import com.foodbridge.service.AuthService;
import com.foodbridge.service.NotificationService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final AuthService authService;
    private final NotificationService notificationService;

    public NotificationController(AuthService authService, NotificationService notificationService) {
        this.authService = authService;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<NotificationView> listNotifications(Authentication auth) {
        User user = authService.getByEmail(auth.getName());
        return notificationService.getForUser(user.getId());
    }

    @PostMapping("/{id}/read")
    public Map<String, Boolean> markRead(@PathVariable Long id, Authentication auth) {
        User user = authService.getByEmail(auth.getName());
        notificationService.markRead(id, user.getId());
        return Map.of("ok", true);
    }

    @PostMapping("/read-all")
    public Map<String, Boolean> markAllRead(Authentication auth) {
        User user = authService.getByEmail(auth.getName());
        notificationService.markAllRead(user.getId());
        return Map.of("ok", true);
    }
}
