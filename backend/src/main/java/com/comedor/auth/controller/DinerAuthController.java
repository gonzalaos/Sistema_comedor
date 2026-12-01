package com.comedor.auth.controller;

import com.comedor.auth.dto.AuthResponseDto;
import com.comedor.auth.dto.DinerLoginRequest;
import com.comedor.auth.dto.DinerProfileDto;
import com.comedor.auth.dto.DinerRegisterRequest;
import com.comedor.auth.service.DinerAuthService;
import com.comedor.shared.security.AuthenticatedUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/diner")
public class DinerAuthController {

    private final DinerAuthService dinerAuthService;

    public DinerAuthController(DinerAuthService dinerAuthService) {
        this.dinerAuthService = dinerAuthService;
    }

    @PostMapping("/auth/register")
    public ResponseEntity<AuthResponseDto> register(@RequestBody DinerRegisterRequest request) {
        AuthResponseDto response = dinerAuthService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponseDto> login(@RequestBody DinerLoginRequest request) {
        AuthResponseDto response = dinerAuthService.login(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<DinerProfileDto> getCurrentDiner(@AuthenticationPrincipal AuthenticatedUser user) {
        DinerProfileDto profile = dinerAuthService.getCurrentDiner(user.userId());
        return ResponseEntity.ok(profile);
    }
}
