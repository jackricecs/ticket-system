package com.company.tickets.auth;

import com.company.tickets.auth.dto.LoginResponse;
import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;
import com.company.tickets.security.JwtProperties;
import com.company.tickets.security.JwtTokenProvider;
import com.company.tickets.user.User;
import com.company.tickets.user.UserMapper;
import com.company.tickets.user.dto.UserDto;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;

@Service
public class AuthService {
    private final UserMapper userMapper;
    private final RefreshTokenMapper refreshMapper;
    private final PasswordEncoder encoder;
    private final JwtTokenProvider tokenProvider;
    private final JwtProperties jwtProperties;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UserMapper userMapper,
                       RefreshTokenMapper refreshMapper,
                       PasswordEncoder encoder,
                       JwtTokenProvider tokenProvider,
                       JwtProperties jwtProperties) {
        this.userMapper = userMapper;
        this.refreshMapper = refreshMapper;
        this.encoder = encoder;
        this.tokenProvider = tokenProvider;
        this.jwtProperties = jwtProperties;
    }

    @Transactional
    public LoginResult login(String username, String password) {
        User user = userMapper.findByUsername(username);
        if (user == null || !user.isActive() || !encoder.matches(password, user.getPasswordHash())) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS, "Invalid username or password");
        }
        String access = tokenProvider.createAccessToken(user.getId(), user.getUsername(), user.getRole());
        String refreshRaw = newRefreshRaw();
        persistRefresh(user.getId(), refreshRaw);

        LoginResponse body = new LoginResponse(access, jwtProperties.accessTokenTtlSeconds(), UserDto.from(user));
        return new LoginResult(body, refreshRaw, jwtProperties.refreshTokenTtlSeconds());
    }

    @Transactional
    public LoginResult refresh(String refreshRaw) {
        if (refreshRaw == null || refreshRaw.isBlank()) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "Missing refresh token");
        }
        String hash = sha256(refreshRaw);
        RefreshToken token = refreshMapper.findByHash(hash);
        if (token == null || token.isRevoked() || token.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "Refresh token invalid or expired");
        }
        User user = userMapper.findById(token.getUserId());
        if (user == null || !user.isActive()) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "User inactive");
        }
        // Rotate: revoke the presented token, issue a new one.
        refreshMapper.revoke(token.getId());
        String newRefreshRaw = newRefreshRaw();
        persistRefresh(user.getId(), newRefreshRaw);

        String access = tokenProvider.createAccessToken(user.getId(), user.getUsername(), user.getRole());
        LoginResponse body = new LoginResponse(access, jwtProperties.accessTokenTtlSeconds(), UserDto.from(user));
        return new LoginResult(body, newRefreshRaw, jwtProperties.refreshTokenTtlSeconds());
    }

    @Transactional
    public void logout(String refreshRaw) {
        if (refreshRaw == null || refreshRaw.isBlank()) return;
        RefreshToken token = refreshMapper.findByHash(sha256(refreshRaw));
        if (token != null && !token.isRevoked()) {
            refreshMapper.revoke(token.getId());
        }
    }

    public UserDto me(long userId) {
        User u = userMapper.findById(userId);
        if (u == null) throw new ApiException(ErrorCode.USER_NOT_FOUND, "User not found");
        return UserDto.from(u);
    }

    private void persistRefresh(long userId, String raw) {
        RefreshToken token = new RefreshToken();
        token.setUserId(userId);
        token.setTokenHash(sha256(raw));
        token.setExpiresAt(OffsetDateTime.now().plusSeconds(jwtProperties.refreshTokenTtlSeconds()));
        refreshMapper.insert(token);
    }

    private String newRefreshRaw() {
        byte[] buf = new byte[48];
        random.nextBytes(buf);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(buf);
    }

    private String sha256(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public record LoginResult(LoginResponse response, String refreshToken, long refreshTtlSeconds) {
    }
}
