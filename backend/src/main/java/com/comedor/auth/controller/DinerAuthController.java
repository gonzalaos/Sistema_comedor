package com.comedor.auth.controller;

import com.comedor.auth.dto.AuthResponseDto;
import com.comedor.auth.dto.DinerLoginRequest;
import com.comedor.auth.dto.DinerRegisterRequest;
import com.comedor.auth.service.DinerAuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/diner/auth")
public class DinerAuthController {

    private final DinerAuthService dinerAuthService;

    public DinerAuthController(DinerAuthService dinerAuthService) {
        this.dinerAuthService = dinerAuthService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponseDto> register(@RequestBody DinerRegisterRequest request) {
        AuthResponseDto response = dinerAuthService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDto> login(@RequestBody DinerLoginRequest request) {
        AuthResponseDto response = dinerAuthService.login(request);
        return ResponseEntity.ok(response);
    }
}
