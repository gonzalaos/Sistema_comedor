package com.comedor.establishment.service;

import com.comedor.auth.model.User;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.dto.EstablishmentSummaryDto;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.exception.ApiException;
import com.comedor.shared.text.TextNormalizer;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EstablishmentService {

    private final EstablishmentRepository establishmentRepository;
    private final UserRepository userRepository;
    private final EstablishmentScheduleService scheduleService;

    public EstablishmentService(
            EstablishmentRepository establishmentRepository,
            UserRepository userRepository,
            EstablishmentScheduleService scheduleService
    ) {
        this.establishmentRepository = establishmentRepository;
        this.userRepository = userRepository;
        this.scheduleService = scheduleService;
    }

    @Transactional(readOnly = true)
    public List<EstablishmentSummaryDto> listEstablishments(String query) {
        List<Establishment> establishments;

        if (query == null || query.trim().isEmpty()) {
            establishments = establishmentRepository.findByEnabledTrueOrderByNameAsc();
        } else {
            String normalizedQuery = TextNormalizer.normalizeForSearch(query.trim());
            establishments = establishmentRepository.searchEnabledByNormalizedName(normalizedQuery);
        }

        Map<UUID, EstablishmentScheduleService.EstablishmentScheduleSnapshot> snapshots =
                scheduleService.buildSummarySnapshotsByEstablishmentIds(establishments);
        return establishments.stream()
                .map(e -> EstablishmentScheduleService.toSummaryDto(e, snapshots.get(e.getId()), e.isOpen()))
                .toList();
    }

    @Transactional
    public EstablishmentSummaryDto selectEstablishment(UUID userId, UUID establishmentId) {
        if (establishmentId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Por favor revisa los datos ingresados.",
                    Map.of("establishmentId", "El identificador del establecimiento es obligatorio."));
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas."));

        Establishment venue = establishmentRepository.findByIdAndEnabledTrue(establishmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ESTABLISHMENT_UNAVAILABLE", "El establecimiento seleccionado no está disponible."));

        user.setActiveEstablishmentId(venue.getId());
        userRepository.save(user);

        EstablishmentScheduleService.EstablishmentScheduleSnapshot snapshot = scheduleService.buildSummarySnapshot(venue);
        return EstablishmentScheduleService.toSummaryDto(venue, snapshot, venue.isOpen());
    }

    @Transactional
    public void clearActiveEstablishment(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Credenciales inválidas."));

        user.setActiveEstablishmentId(null);
        userRepository.save(user);
    }
}
