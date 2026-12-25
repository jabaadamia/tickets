package ge.ticketebi.ticketebi_backend.security;

import ge.ticketebi.ticketebi_backend.domain.dto.MessageResponse;
import ge.ticketebi.ticketebi_backend.domain.dto.auth.*;
import ge.ticketebi.ticketebi_backend.security.verification.VerificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final VerificationService verificationService;
    private final RefreshTokenCookieHelper cookieHelper;

    @PostMapping("/register")
    public ResponseEntity<MessageResponse> register(@RequestBody @Valid RegisterRequestDto request) {
        MessageResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/register-organizer")
    public ResponseEntity<MessageResponse> registerAsOrganizer(@RequestBody @Valid RegisterRequestDto request) {
        MessageResponse response = authService.registerAsOrganizer(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AccessTokenResponseDto> login(@RequestBody @Valid LoginRequestDto request) {
        AuthTokensDto loginResult = authService.login(request);
        ResponseCookie refreshTokenCookie = cookieHelper.buildRefreshTokenCookie(loginResult.getRefreshToken());
        AccessTokenResponseDto response = new AccessTokenResponseDto(loginResult.getAccessToken());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.toString())
                .body(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<MessageResponse> logout(
            @CookieValue(name = RefreshTokenCookieHelper.COOKIE_NAME, required = false) String refreshToken) {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean isAuthenticated = authentication != null
                && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken);

        if (refreshToken != null && !refreshToken.isBlank()) {
            if (isAuthenticated) {
                RefreshTokenRequestDto refreshTokenRequestDto = new RefreshTokenRequestDto();
                refreshTokenRequestDto.setRefreshToken(refreshToken);
                authService.logout(refreshTokenRequestDto, authentication.getName());
            } else {
                authService.revokeRefreshTokenIfPresent(refreshToken);
            }
        }

        ResponseCookie clearCookie = cookieHelper.buildClearCookie();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .body(new MessageResponse("Logged out successfully"));
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<AccessTokenResponseDto> refreshToken(
            @CookieValue(name = RefreshTokenCookieHelper.COOKIE_NAME, required = false) String refreshToken) {

        if (refreshToken == null || refreshToken.isBlank()) {
            throw new AuthenticationCredentialsNotFoundException("Refresh token not found or expired");
        }

        RefreshTokenRequestDto refreshTokenRequestDto = new RefreshTokenRequestDto();
        refreshTokenRequestDto.setRefreshToken(refreshToken);

        AuthTokensDto tokens = authService.refreshToken(refreshTokenRequestDto);

        ResponseCookie refreshTokenCookie = cookieHelper.buildRefreshTokenCookie(tokens.getRefreshToken());
        AccessTokenResponseDto response = new AccessTokenResponseDto(tokens.getAccessToken());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.toString())
                .body(response);
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<MessageResponse> resendVerification(@RequestParam String email) {
        verificationService.resendVerification(email);
        return ResponseEntity.ok(new MessageResponse("If an unverified account exists for this email, a verification link has been sent."));
    }

    @GetMapping("/verify")
    public ResponseEntity<MessageResponse> verify(@RequestParam String token) {
        verificationService.verify(token);
        return ResponseEntity.ok(new MessageResponse("Email verified. You can now log in."));
    }
}