package com.comedor.establishment.config;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import com.comedor.shared.text.TextNormalizer;
import java.util.UUID;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
public class DevSeedInitializer implements CommandLineRunner {

    private final EstablishmentRepository establishmentRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DevSeedInitializer(
            EstablishmentRepository establishmentRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.establishmentRepository = establishmentRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Establishment central = seedEstablishment("Comedor Central", true, true);
        seedEstablishment("Comedor Norte", true, false);
        seedEstablishment("Comedor Unión", true, true);
        seedEstablishment("Comedor Suspendido", false, true);

        seedDevStaffUser("admin.dev@comedor.local", "DevPass2026", UserRole.ADMIN, central.getId());
        seedDevStaffUser("chef.dev@comedor.local", "DevPass2026", UserRole.CHEF, central.getId());
        seedDevStaffUser("counter.dev@comedor.local", "DevPass2026", UserRole.COUNTER_MANAGER, central.getId());
    }

    private Establishment seedEstablishment(String name, boolean enabled, boolean open) {
        String normalized = TextNormalizer.normalizeForSearch(name);
        return establishmentRepository.findAll().stream()
                .filter(e -> e.getNormalizedName().equalsIgnoreCase(normalized))
                .findFirst()
                .orElseGet(() -> {
                    Establishment establishment = new Establishment(UUID.randomUUID(), name, normalized, enabled, open);
                    return establishmentRepository.save(establishment);
                });
    }

    private void seedDevStaffUser(String email, String rawPassword, UserRole role, UUID establishmentId) {
        String normalizedEmail = TextNormalizer.normalizeEmail(email);
        if (!userRepository.existsByEmail(normalizedEmail)) {
            User user = new User(UUID.randomUUID(), normalizedEmail, passwordEncoder.encode(rawPassword), role);
            user.setEstablishmentId(establishmentId);
            userRepository.save(user);
        }
    }
}
