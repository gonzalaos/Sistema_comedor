package com.comedor.shared.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.comedor.auth.model.User;
import com.comedor.auth.model.UserRole;
import com.comedor.auth.repository.UserRepository;
import com.comedor.establishment.model.Establishment;
import com.comedor.establishment.repository.EstablishmentRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import java.io.IOException;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

class JwtAuthenticationFilterTest {

    private JwtService jwtService;
    private UserRepository userRepository;
    private EstablishmentRepository establishmentRepository;
    private JwtAuthenticationFilter filter;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        JwtProperties props = new JwtProperties();
        jwtService = new JwtService(props);
        userRepository = mock(UserRepository.class);
        establishmentRepository = mock(EstablishmentRepository.class);
        filter = new JwtAuthenticationFilter(jwtService, userRepository, establishmentRepository);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("Authenticates valid token for active DINER")
    void testValidToken() throws ServletException, IOException {
        UUID userId = UUID.randomUUID();
        String token = jwtService.generateToken(userId, "diner@mail.com", UserRole.DINER);

        User user = new User(userId, "diner@mail.com", "hash", UserRole.DINER);
        user.setActive(true);
        user.setDeletedAt(null);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);

        filter.doFilterInternal(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNotNull();
        AuthenticatedUser principal = (AuthenticatedUser) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        assertThat(principal.userId()).isEqualTo(userId);
        assertThat(principal.email()).isEqualTo("diner@mail.com");
    }

    @Test
    @DisplayName("Rejects and clears context when user is deactivated in database (mid-session suspension)")
    void testDeactivatedUser() throws ServletException, IOException {
        UUID userId = UUID.randomUUID();
        String token = jwtService.generateToken(userId, "diner@mail.com", UserRole.DINER);

        User user = new User(userId, "diner@mail.com", "hash", UserRole.DINER);
        user.setActive(false);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);

        filter.doFilterInternal(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    @DisplayName("Rejects and clears context when user is soft-deleted")
    void testSoftDeletedUser() throws ServletException, IOException {
        UUID userId = UUID.randomUUID();
        String token = jwtService.generateToken(userId, "diner@mail.com", UserRole.DINER);

        User user = new User(userId, "diner@mail.com", "hash", UserRole.DINER);
        user.setActive(true);
        user.setDeletedAt(Instant.now());
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);

        filter.doFilterInternal(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    @DisplayName("Ignores requests without Authorization header")
    void testNoHeader() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);

        filter.doFilterInternal(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    @DisplayName("Authenticates valid Staff token when assigned establishment is enabled")
    void testValidStaffTokenWithEnabledEstablishment() throws ServletException, IOException {
        UUID userId = UUID.randomUUID();
        UUID establishmentId = UUID.randomUUID();
        String token = jwtService.generateToken(userId, "chef.dev@comedor.local", UserRole.CHEF, establishmentId);

        User user = new User(userId, "chef.dev@comedor.local", "hash", UserRole.CHEF);
        user.setActive(true);
        user.setEstablishmentId(establishmentId);
        Establishment establishment = new Establishment(establishmentId, "Comedor Central", "comedor central", true, true);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(establishmentRepository.findById(establishmentId)).thenReturn(Optional.of(establishment));

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        filter.doFilterInternal(request, new MockHttpServletResponse(), mock(FilterChain.class));

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNotNull();
        AuthenticatedUser principal = (AuthenticatedUser) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        assertThat(principal.establishmentId()).isEqualTo(establishmentId);
    }

    @Test
    @DisplayName("Rejects Staff token when assigned establishment is disabled or missing")
    void testRejectsStaffWhenEstablishmentDisabledOrMissing() throws ServletException, IOException {
        UUID userId = UUID.randomUUID();
        UUID establishmentId = UUID.randomUUID();
        String token = jwtService.generateToken(userId, "chef.dev@comedor.local", UserRole.CHEF, establishmentId);

        User user = new User(userId, "chef.dev@comedor.local", "hash", UserRole.CHEF);
        user.setActive(true);
        user.setEstablishmentId(establishmentId);
        Establishment disabled = new Establishment(establishmentId, "Comedor Suspendido", "comedor suspendido", false, true);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(establishmentRepository.findById(establishmentId)).thenReturn(Optional.of(disabled));

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        filter.doFilterInternal(request, new MockHttpServletResponse(), mock(FilterChain.class));

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();

        user.setEstablishmentId(null);
        filter.doFilterInternal(request, new MockHttpServletResponse(), mock(FilterChain.class));
        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }
}
