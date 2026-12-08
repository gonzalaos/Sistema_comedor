package com.comedor.menu.controller;

import com.comedor.menu.dto.CreateDishRequest;
import com.comedor.menu.dto.KitchenDishDetailDto;
import com.comedor.menu.dto.KitchenDishSummaryDto;
import com.comedor.menu.dto.ReplaceDishIngredientsRequest;
import com.comedor.menu.dto.UpdateDishRequest;
import com.comedor.menu.model.DishStatus;
import com.comedor.menu.service.KitchenDishService;
import com.comedor.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/kitchen/dishes")
public class KitchenDishController {

    private final KitchenDishService kitchenDishService;

    public KitchenDishController(KitchenDishService kitchenDishService) {
        this.kitchenDishService = kitchenDishService;
    }

    @GetMapping
    public ResponseEntity<List<KitchenDishSummaryDto>> listDishes(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) DishStatus status,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(kitchenDishService.listDishes(user.establishmentId(), status, search));
    }

    @GetMapping("/{dishId}")
    public ResponseEntity<KitchenDishDetailDto> getDishDetail(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID dishId
    ) {
        return ResponseEntity.ok(kitchenDishService.getDishDetail(user.establishmentId(), dishId));
    }

    @PostMapping
    public ResponseEntity<KitchenDishDetailDto> createDish(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateDishRequest request
    ) {
        KitchenDishDetailDto created = kitchenDishService.createDish(user.establishmentId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{dishId}")
    public ResponseEntity<KitchenDishDetailDto> updateDish(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID dishId,
            @Valid @RequestBody UpdateDishRequest request
    ) {
        return ResponseEntity.ok(kitchenDishService.updateDish(user.establishmentId(), dishId, request));
    }

    @PutMapping(value = "/{dishId}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<KitchenDishDetailDto> uploadDishPhoto(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID dishId,
            @RequestPart("file") MultipartFile file
    ) {
        return ResponseEntity.ok(kitchenDishService.uploadDishPhoto(user.establishmentId(), dishId, file));
    }

    @PutMapping("/{dishId}/ingredients")
    public ResponseEntity<KitchenDishDetailDto> replaceDishIngredients(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID dishId,
            @Valid @RequestBody ReplaceDishIngredientsRequest request
    ) {
        return ResponseEntity.ok(kitchenDishService.replaceDishIngredients(user.establishmentId(), dishId, request));
    }

    @PostMapping("/{dishId}/submit")
    public ResponseEntity<KitchenDishDetailDto> submitDishForReview(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID dishId
    ) {
        return ResponseEntity.ok(kitchenDishService.submitDishForReview(user.establishmentId(), dishId));
    }

    @DeleteMapping("/{dishId}")
    public ResponseEntity<Void> deleteDish(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID dishId
    ) {
        kitchenDishService.deleteDish(user.establishmentId(), dishId);
        return ResponseEntity.noContent().build();
    }
}
