package com.comedor.inventory.controller;

import com.comedor.inventory.dto.AddIngredientBatchRequest;
import com.comedor.inventory.dto.AdjustIngredientStockRequest;
import com.comedor.inventory.dto.AdminIngredientDto;
import com.comedor.inventory.dto.CreateIngredientRequest;
import com.comedor.inventory.dto.UpdateIngredientRequest;
import com.comedor.inventory.service.InventoryService;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/ingredients")
public class AdminInventoryController {

    private final InventoryService inventoryService;

    public AdminInventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public ResponseEntity<List<AdminIngredientDto>> listIngredients(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(name = "status", defaultValue = "ACTIVE") String status,
            @RequestParam(name = "q", required = false) String query
    ) {
        return ResponseEntity.ok(inventoryService.listAdminIngredients(user.establishmentId(), status, query));
    }

    @PostMapping
    public ResponseEntity<AdminIngredientDto> createIngredient(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateIngredientRequest request
    ) {
        AdminIngredientDto created = inventoryService.createIngredient(user.establishmentId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{ingredientId}")
    public ResponseEntity<AdminIngredientDto> updateIngredient(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID ingredientId,
            @Valid @RequestBody UpdateIngredientRequest request
    ) {
        return ResponseEntity.ok(inventoryService.updateIngredient(user.establishmentId(), ingredientId, request));
    }

    @PatchMapping("/{ingredientId}/discontinue")
    public ResponseEntity<AdminIngredientDto> discontinueIngredient(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID ingredientId
    ) {
        return ResponseEntity.ok(inventoryService.discontinueIngredient(user.establishmentId(), ingredientId));
    }

    @PatchMapping("/{ingredientId}/reactivate")
    public ResponseEntity<AdminIngredientDto> reactivateIngredient(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID ingredientId
    ) {
        return ResponseEntity.ok(inventoryService.reactivateIngredient(user.establishmentId(), ingredientId));
    }

    @PostMapping("/{ingredientId}/batches")
    public ResponseEntity<AdminIngredientDto> addIngredientBatch(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID ingredientId,
            @Valid @RequestBody AddIngredientBatchRequest request
    ) {
        AdminIngredientDto updated = inventoryService.addIngredientBatch(user.establishmentId(), ingredientId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(updated);
    }

    @PatchMapping("/{ingredientId}/stock")
    public ResponseEntity<AdminIngredientDto> adjustIngredientStock(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID ingredientId,
            @Valid @RequestBody AdjustIngredientStockRequest request
    ) {
        return ResponseEntity.ok(inventoryService.adjustIngredientStock(user.establishmentId(), ingredientId, request));
    }
}
