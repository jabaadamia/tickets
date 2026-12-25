package ge.ticketebi.ticketebi_backend.security.oauth2;

import ge.ticketebi.ticketebi_backend.domain.entities.AuthProvider;
import ge.ticketebi.ticketebi_backend.domain.entities.Role;
import ge.ticketebi.ticketebi_backend.domain.entities.User;
import ge.ticketebi.ticketebi_backend.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CustomOidcUserService extends OidcUserService {

    private final UserRepository userRepository;

    @Override
    @Transactional
    public OidcUser loadUser(OidcUserRequest userRequest) throws OAuth2AuthenticationException {
        OidcUser oidcUser = super.loadUser(userRequest);

        String sub = oidcUser.getAttribute("sub");
        String email = oidcUser.getAttribute("email");
        Boolean emailVerified = oidcUser.getEmailVerified();

        if (email == null || email.isBlank() || !Boolean.TRUE.equals(emailVerified)) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("email_not_verified", "Google account email must be verified", null)
            );
        }

        User user = userRepository.findByProviderId(sub)
                .orElseGet(() -> {
                    User existingUser = userRepository.findByEmail(email).orElse(null);
                    if (existingUser != null) {
                        existingUser.setAuthProvider(AuthProvider.GOOGLE);
                        existingUser.setProviderId(sub);
                        if (!existingUser.isEnabled()) existingUser.setEnabled(true);
                        return userRepository.save(existingUser);
                    } else {
                        String candidateUsername = resolveUniqueUsername(email);
                        User newUser = User.builder()
                                .username(candidateUsername)
                                .email(email)
                                .password(null)
                                .enabled(true)
                                .role(Role.CUSTOMER)
                                .authProvider(AuthProvider.GOOGLE)
                                .providerId(sub)
                                .build();
                        return userRepository.save(newUser);
                    }
                });

        return new CustomOidcUserPrincipal(oidcUser, user);
    }

    private String resolveUniqueUsername(String email) {
        if (!userRepository.existsByUsername(email)) {
            return email;
        }
        String prefix = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 6);
        return prefix + "_" + suffix;
    }
}