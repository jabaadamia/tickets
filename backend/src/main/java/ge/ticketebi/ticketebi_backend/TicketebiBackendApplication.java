package ge.ticketebi.ticketebi_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TicketebiBackendApplication {
	public static void main(String[] args) {
		SpringApplication.run(TicketebiBackendApplication.class, args);
	}

}