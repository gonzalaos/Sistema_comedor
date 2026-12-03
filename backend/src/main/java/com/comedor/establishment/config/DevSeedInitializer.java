package com.comedor.establishment.config;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.model.EstablishmentOperatingHours;
import com.comedor.establishment.repository.EstablishmentOperatingHoursRepository;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.text.TextNormalizer;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.UUID;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
public class DevSeedInitializer implements CommandLineRunner {

    private static final LocalTime FULL_DAY_OPEN = LocalTime.MIDNIGHT;
    private static final LocalTime FULL_DAY_CLOSE = LocalTime.of(23, 59, 59);

    private final EstablishmentRepository establishmentRepository;
    private final EstablishmentOperatingHoursRepository operatingHoursRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DevSeedInitializer(
            EstablishmentRepository establishmentRepository,
            EstablishmentOperatingHoursRepository operatingHoursRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.establishmentRepository = establishmentRepository;
        this.operatingHoursRepository = operatingHoursRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Establishment central = seedEstablishment("Comedor Central", "comedor-central", true, true);
        seedEstablishment("Comedor Norte", "comedor-norte", true, false);
        seedEstablishment("Comedor Unión", "comedor-union", true, true);
        seedEstablishment("Comedor Suspendido", "comedor-suspendido", false, true);

        seedDevStaffUser(
                "admin.dev@comedor.local",
                "Lucía",
                "Fernández",
                "lucia.fernandez.personal@dev.local",
                "DevPass2026",
                UserRole.ADMIN,
                central.getId()
        );
        seedDevStaffUser(
                "chef.dev@comedor.local",
                "Carlos",
                "Gómez",
                "carlos.gomez.personal@dev.local",
                "DevPass2026",
                UserRole.CHEF,
                central.getId()
        );
        seedDevStaffUser(
                "counter.dev@comedor.local",
                "Ana",
                "López",
                "ana.lopez.personal@dev.local",
                "DevPass2026",
                UserRole.COUNTER_MANAGER,
                central.getId()
        );
    }

    private Establishment seedEstablishment(String name, String slug, boolean enabled, boolean open) {
        String normalized = TextNormalizer.normalizeForSearch(name);
        Establishment venue = establishmentRepository.findAll().stream()
                .filter(e -> e.getNormalizedName().equalsIgnoreCase(normalized))
                .findFirst()
                .orElseGet(() -> {
                    Establishment establishment = new Establishment(
                            UUID.randomUUID(),
                            name,
                            normalized,
                            slug,
                            Establishment.DEFAULT_TIMEZONE,
                            enabled,
                            open
                    );
                    return establishmentRepository.save(establishment);
                });

        if (operatingHoursRepository.findByEstablishmentId(venue.getId()).isEmpty()) {
            for (DayOfWeek day : DayOfWeek.values()) {
                EstablishmentOperatingHours entry = new EstablishmentOperatingHours(
                        UUID.randomUUID(),
                        venue.getId(),
                        day,
                        open,
                        open ? FULL_DAY_OPEN : null,
                        open ? FULL_DAY_CLOSE : null
                );
                operatingHoursRepository.save(entry);
            }
        }

        return venue;
    }

    private void seedDevStaffUser(
            String email,
            String firstName,
            String lastName,
            String contactEmail,
            String rawPassword,
            UserRole role,
            UUID establishmentId
    ) {
        String normalizedEmail = TextNormalizer.normalizeEmail(email);
        String normalizedContactEmail = TextNormalizer.normalizeEmail(contactEmail);
        if (!userRepository.existsByEmail(normalizedEmail)) {
            User user = new User(UUID.randomUUID(), normalizedEmail, passwordEncoder.encode(rawPassword), role);
            user.setFirstName(firstName);
            user.setLastName(lastName);
            user.setContactEmail(normalizedContactEmail);
            user.setEstablishmentId(establishmentId);
            userRepository.save(user);
        }
    }
}
