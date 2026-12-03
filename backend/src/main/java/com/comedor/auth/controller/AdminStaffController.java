package com.comedor.auth.controller;

import com.comedor.auth.dto.CreateStaffRequest;
import com.comedor.auth.dto.StaffCreatedResponseDto;
import com.comedor.auth.dto.StaffMemberDto;
import com.comedor.auth.dto.UpdateStaffRoleRequest;
import com.comedor.auth.service.AdminStaffService;
import com.comedor.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/staff")
public class AdminStaffController {

    private final AdminStaffService adminStaffService;

    public AdminStaffController(AdminStaffService adminStaffService) {
        this.adminStaffService = adminStaffService;
    }

    @GetMapping
    public ResponseEntity<List<StaffMemberDto>> listActiveStaff(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(adminStaffService.listActiveStaff(user.establishmentId()));
    }

    @PostMapping
    public ResponseEntity<StaffCreatedResponseDto> createStaffMember(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateStaffRequest request
    ) {
        StaffCreatedResponseDto response = adminStaffService.createStaffMember(user.establishmentId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PatchMapping("/{staffId}/role")
    public ResponseEntity<StaffMemberDto> updateStaffRole(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID staffId,
            @Valid @RequestBody UpdateStaffRoleRequest request
    ) {
        return ResponseEntity.ok(adminStaffService.updateStaffRole(user.establishmentId(), staffId, request));
    }
}
