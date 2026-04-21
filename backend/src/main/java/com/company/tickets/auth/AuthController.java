package com.company.tickets.auth;

import com.company.tickets.auth.dto.LoginRequest;
import com.company.tickets.auth.dto.LoginResponse;
import com.company.tickets.common.ApiException;
import com.company.tickets.common.ApiResponse;
import com.company.tickets.common.ErrorCode;
import com.company.tickets.security.CurrentUser;
import com.company.tickets.security.LoginRateLimiter;
import com.company.tickets.user.dto.UserDto;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private static final String REFRESH_COOKIE = "refresh_token";

    private final AuthService authService;
    private final LoginRateLimiter rateLimiter;

    public AuthController(AuthService authService, LoginRateLimiter rateLimiter) {
        this.authService = authService;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(@Valid @RequestBody LoginRequest req,
                                                            HttpServletRequest servletRequest,
                                                            HttpServletResponse response) {
        if (!rateLimiter.tryConsume(clientIp(servletRequest))) {
            throw new ApiException(ErrorCode.RATE_LIMITED, "Too many login attempts");
        }
        AuthService.LoginResult result = authService.login(req.username(), req.password());
        writeRefreshCookie(response, result.refreshToken(), result.refreshTtlSeconds());
        return ResponseEntity.ok(ApiResponse.ok(result.response()));
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (StringUtils.hasText(forwarded)) {
            int comma = forwarded.indexOf(',');
            return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        return request.getRemoteAddr();
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<LoginResponse>> refresh(@CookieValue(value = REFRESH_COOKIE, required = false) String refreshToken,
                                                              HttpServletResponse response) {
        AuthService.LoginResult result = authService.refresh(refreshToken);
        writeRefreshCookie(response, result.refreshToken(), result.refreshTtlSeconds());
        return ResponseEntity.ok(ApiResponse.ok(result.response()));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(@CookieValue(value = REFRESH_COOKIE, required = false) String refreshToken,
                                                    HttpServletResponse response) {
        authService.logout(refreshToken);
        clearRefreshCookie(response);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @GetMapping("/me")
    public ApiResponse<UserDto> me() {
        return ApiResponse.ok(authService.me(CurrentUser.require().id()));
    }

    private void writeRefreshCookie(HttpServletResponse response, String value, long ttlSeconds) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(ttlSeconds)
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(0)
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }
}
