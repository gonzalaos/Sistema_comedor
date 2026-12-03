package com.comedor.establishment.controller;

import com.comedor.establishment.dto.OperatingHoursDto;
import com.comedor.establishment.dto.UpdateOperatingHoursRequest;
import com.comedor.establishment.service.EstablishmentScheduleService;
import com.comedor.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/establishment/operating-hours")
public class AdminOperatingHoursController {

    private final EstablishmentScheduleService scheduleService;

    public AdminOperatingHoursController(EstablishmentScheduleService scheduleService) {
        this.scheduleService = scheduleService;
    }

    @GetMapping
    public ResponseEntity<OperatingHoursDto> getOperatingHours(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(scheduleService.getOperatingHours(user.establishmentId()));
    }

    @PutMapping
    public ResponseEntity<OperatingHoursDto> updateOperatingHours(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody UpdateOperatingHoursRequest request
    ) {
        return ResponseEntity.ok(scheduleService.updateOperatingHours(user.establishmentId(), request));
    }
}
