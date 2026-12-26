package ge.ticketebi.ticketebi_backend.security;

import ge.ticketebi.ticketebi_backend.config.PostgresTestContainer;
import ge.ticketebi.ticketebi_backend.domain.entities.AuthProvider;
import ge.ticketebi.ticketebi_backend.domain.entities.Role;
import ge.ticketebi.ticketebi_backend.domain.entities.User;
import ge.ticketebi.ticketebi_backend.repositories.UserRepository;
import ge.ticketebi.ticketebi_backend.security.jwt.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityIntegrationTest {

    static {
        PostgresTestContainer.getInstance().start();
    }

    @DynamicPropertySource
    static void overrideProps(DynamicPropertyRegistry registry) {
        PostgresTestContainer container = PostgresTestContainer.getInstance();
        registry.add("spring.datasource.url", container::getJdbcUrl);
        registry.add("spring.datasource.username", container::getUsername);
        registry.add("spring.datasource.password", container::getPassword);
    }

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    private User customer;

    @BeforeEach
    void setUp() {
        customer = userRepository.findByUsername("sec_customer").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("sec_customer")
                        .email("sec_customer@example.com")
                        .password(passwordEncoder.encode("StrongPass1"))
                        .enabled(true)
                        .authProvider(AuthProvider.LOCAL)
                        .role(Role.CUSTOMER)
                        .build())
        );
    }

    @Test
    void healthEndpoint_shouldBePublicAndReturnUp() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void myEvents_shouldReturn401_whenUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/events/my"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void login_shouldReturn401_whenCredentialsAreInvalid() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"sec_customer@example.com\",\"password\":\"WrongPass9\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void refreshToken_shouldReturn401_whenCookieIsMissing() throws Exception {
        mockMvc.perform(post("/api/auth/refresh-token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshTokenUsedAsBearer_shouldBeRejectedWith401() throws Exception {
        String refreshToken = jwtService.generateRefreshToken(customer);

        mockMvc.perform(get("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + refreshToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createLocation_shouldReturn403_forCustomerRole() throws Exception {
        String accessToken = jwtService.generateAccessToken(customer);

        mockMvc.perform(post("/api/locations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Unauthorized Venue",
                                  "address": "1 Main St",
                                  "city": "Tbilisi",
                                  "latitude": 41.7,
                                  "longitude": 44.8
                                }
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void stripeWebhook_shouldReturn400_whenSignatureMissing() throws Exception {
        mockMvc.perform(post("/api/payments/stripe/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"checkout.session.completed\"}"))
                .andExpect(status().isBadRequest());
    }
}
