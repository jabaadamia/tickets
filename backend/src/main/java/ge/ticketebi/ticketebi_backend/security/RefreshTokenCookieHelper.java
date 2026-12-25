package ge.ticketebi.ticketebi_backend.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

@Component
public class RefreshTokenCookieHelper {

    public static final String COOKIE_NAME = "refreshToken";
    private static final String COOKIE_PATH = "/api/auth";

    @Value("${app.security.jwt.refresh-ttl-days:30}")
    private long refreshTtlDays = 30;

    @Value("${app.security.cookie.secure:false}")
    private boolean secureCookie = false;

    @Value("${app.security.cookie.same-site:Lax}")
    private String sameSite = "Lax";

    public ResponseCookie buildRefreshTokenCookie(String refreshToken) {
        return ResponseCookie.from(COOKIE_NAME, refreshToken)
                .httpOnly(true)
                .secure(secureCookie)
                .path(COOKIE_PATH)
                .maxAge(TimeUnit.DAYS.toSeconds(refreshTtlDays))
                .sameSite(sameSite)
                .build();
    }

    public ResponseCookie buildClearCookie() {
        return ResponseCookie.from(COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secureCookie)
                .path(COOKIE_PATH)
                .maxAge(0)
                .sameSite(sameSite)
                .build();
    }
}
