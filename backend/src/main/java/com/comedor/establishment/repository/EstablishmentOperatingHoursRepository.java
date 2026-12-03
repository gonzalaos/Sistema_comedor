package com.comedor.establishment.repository;

import com.comedor.establishment.model.EstablishmentOperatingHours;
import java.time.DayOfWeek;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EstablishmentOperatingHoursRepository extends JpaRepository<EstablishmentOperatingHours, UUID> {

    List<EstablishmentOperatingHours> findByEstablishmentId(UUID establishmentId);

    List<EstablishmentOperatingHours> findByEstablishmentIdIn(Collection<UUID> establishmentIds);

    Optional<EstablishmentOperatingHours> findByEstablishmentIdAndDayOfWeek(UUID establishmentId, DayOfWeek dayOfWeek);

    void deleteByEstablishmentId(UUID establishmentId);
}
