package ge.ticketebi.ticketebi_backend.controllers;

import ge.ticketebi.ticketebi_backend.domain.dto.MessageResponse;
import ge.ticketebi.ticketebi_backend.domain.dto.UserDto;
import ge.ticketebi.ticketebi_backend.domain.dto.UserUpdateRequest;
import ge.ticketebi.ticketebi_backend.domain.entities.User;
import ge.ticketebi.ticketebi_backend.security.RefreshTokenCookieHelper;
import ge.ticketebi.ticketebi_backend.services.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final RefreshTokenCookieHelper cookieHelper;

    @GetMapping("/me")
    public ResponseEntity<UserDto> me(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(userService.me(user));
    }

    @PatchMapping("/update")
    public ResponseEntity<UserDto> update(
            @RequestBody @Valid UserUpdateRequest userUpdateRequest,
            @AuthenticationPrincipal User user
            ) {
        return ResponseEntity.ok(userService.updateUser(userUpdateRequest, user));
    }

    @DeleteMapping("/delete")
    public ResponseEntity<MessageResponse> delete(@AuthenticationPrincipal User user) {
        MessageResponse response = userService.deleteUser(user);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookieHelper.buildClearCookie().toString())
                .body(response);
    }

}
