package ge.ticketebi.ticketebi_backend;

import ge.ticketebi.ticketebi_backend.config.PostgresTestContainer;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest
@ActiveProfiles("test")
class TicketebiBackendApplicationTests {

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

	@Test
	void contextLoads() {
	}

}
