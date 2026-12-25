package ge.ticketebi.ticketebi_backend.security;

import ge.ticketebi.ticketebi_backend.security.jwt.JwtService;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    private JwtService jwtService;
    @Mock private UserDetailsService userDetailsService;
    @Mock private FilterChain filterChain;

    private JwtAuthenticationFilter filter;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "secret", "super-secret-test-key-with-plenty-of-entropy-12345");
        ReflectionTestUtils.setField(jwtService, "issuer", "ticketebi");
        ReflectionTestUtils.setField(jwtService, "accessTtlMin", 60L);
        ReflectionTestUtils.setField(jwtService, "refreshTtlDays", 7L);
        filter = new JwtAuthenticationFilter(jwtService, userDetailsService);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void doFilter_shouldRejectRefreshTokenAsBearerToken() throws Exception {
        UserDetails user = new User("alice", "pw", List.of(() -> "ROLE_CUSTOMER"));
        String refreshToken = jwtService.generateRefreshToken(user);

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/orders/my");
        req.addHeader(HttpHeaders.AUTHORIZATION, "Bearer " + refreshToken);
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, filterChain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        verifyNoInteractions(userDetailsService);
        verify(filterChain).doFilter(req, res);
    }

    @Test
    void doFilter_shouldRejectDisabledUser() throws Exception {
        UserDetails disabledUser = new User("alice", "pw", false, true, true, true, List.of(() -> "ROLE_CUSTOMER"));
        String accessToken = jwtService.generateAccessToken(disabledUser);
        when(userDetailsService.loadUserByUsername("alice")).thenReturn(disabledUser);

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/orders/my");
        req.addHeader(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken);
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, filterChain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        verify(filterChain).doFilter(req, res);
    }

    @Test
    void doFilter_shouldHandleDeletedOrRenamedUserWithoutThrowing() throws Exception {
        UserDetails user = new User("oldName", "pw", List.of(() -> "ROLE_CUSTOMER"));
        String accessToken = jwtService.generateAccessToken(user);
        when(userDetailsService.loadUserByUsername("oldName")).thenThrow(new UsernameNotFoundException("not found"));

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/orders/my");
        req.addHeader(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken);
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, filterChain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        verify(filterChain).doFilter(req, res);
    }

    @Test
    void doFilter_shouldAuthenticateValidAccessTokenForEnabledUser() throws Exception {
        UserDetails user = new User("alice", "pw", List.of(() -> "ROLE_CUSTOMER"));
        String accessToken = jwtService.generateAccessToken(user);
        when(userDetailsService.loadUserByUsername("alice")).thenReturn(user);

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/orders/my");
        req.addHeader(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken);
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, filterChain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNotNull();
        assertThat(SecurityContextHolder.getContext().getAuthentication().getName()).isEqualTo("alice");
        verify(filterChain).doFilter(req, res);
    }
}
