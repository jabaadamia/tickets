package ge.ticketebi.ticketebi_backend.exceptions;

import ge.ticketebi.ticketebi_backend.domain.dto.MessageResponse;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void badCredentials_shouldReturn401() {
        ResponseEntity<MessageResponse> res = handler.handleBadCredentials(new BadCredentialsException("bad"));
        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void disabledUser_shouldReturn403() {
        ResponseEntity<MessageResponse> res = handler.handleDisabledUser(new DisabledException("disabled"));
        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void dataIntegrityViolation_shouldReturn409() {
        ResponseEntity<MessageResponse> res = handler.handleDataIntegrityViolation(
                new DataIntegrityViolationException("duplicate key"));
        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void maxUploadSize_shouldReturn413() {
        ResponseEntity<MessageResponse> res = handler.handleMaxUploadSize(new MaxUploadSizeExceededException(5_000_000));
        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.PAYLOAD_TOO_LARGE);
    }
}
