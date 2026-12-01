package com.comedor.establishment.controller;

import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.establishment.dto.SelectEstablishmentRequest;
import com.comedor.establishment.service.EstablishmentService;
import com.comedor.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class EstablishmentController {

    private final EstablishmentService establishmentService;

    public EstablishmentController(EstablishmentService establishmentService) {
        this.establishmentService = establishmentService;
    }

    @GetMapping("/establishments")
    public ResponseEntity<List<EstablishmentSummaryDto>> listEstablishments(
            @RequestParam(name = "q", required = false) String query
    ) {
        List<EstablishmentSummaryDto> results = establishmentService.listEstablishments(query);
        return ResponseEntity.ok(results);
    }

    @PutMapping("/diner/active-establishment")
    public ResponseEntity<EstablishmentSummaryDto> selectActiveEstablishment(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SelectEstablishmentRequest request
    ) {
        EstablishmentSummaryDto updated = establishmentService.selectEstablishment(user.userId(), request.establishmentId());
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/diner/active-establishment")
    public ResponseEntity<Void> clearActiveEstablishment(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        establishmentService.clearActiveEstablishment(user.userId());
        return ResponseEntity.noContent().build();
    }
}
