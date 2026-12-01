package com.comedor.auth.controller;

import com.comedor.auth.dto.StaffProfileDto;
import com.comedor.auth.service.StaffAuthService;
import com.comedor.shared.security.AuthenticatedUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class StaffContextController {

    private final StaffAuthService staffAuthService;

    public StaffContextController(StaffAuthService staffAuthService) {
        this.staffAuthService = staffAuthService;
    }

    @GetMapping("/staff/me")
    public ResponseEntity<StaffProfileDto> getCurrentStaff(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(staffAuthService.getCurrentStaff(user.userId()));
    }

    @GetMapping("/admin/context")
    public ResponseEntity<StaffProfileDto> getAdminContext(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(staffAuthService.getCurrentStaff(user.userId()));
    }

    @GetMapping("/kitchen/context")
    public ResponseEntity<StaffProfileDto> getKitchenContext(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(staffAuthService.getCurrentStaff(user.userId()));
    }

    @GetMapping("/counter/context")
    public ResponseEntity<StaffProfileDto> getCounterContext(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(staffAuthService.getCurrentStaff(user.userId()));
    }
}
