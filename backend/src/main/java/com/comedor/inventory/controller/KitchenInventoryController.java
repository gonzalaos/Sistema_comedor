package com.comedor.inventory.controller;

import com.comedor.inventory.dto.KitchenIngredientDto;
import com.comedor.inventory.service.InventoryService;
import com.comedor.shared.security.AuthenticatedUser;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/kitchen/ingredients")
public class KitchenInventoryController {

    private final InventoryService inventoryService;

    public KitchenInventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public ResponseEntity<List<KitchenIngredientDto>> listActiveIngredients(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(name = "q", required = false) String query
    ) {
        return ResponseEntity.ok(inventoryService.listKitchenIngredients(user.establishmentId(), query));
    }
}
