package com.company.tickets.user;

import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;
import com.company.tickets.common.PageResult;
import com.company.tickets.user.dto.CreateUserRequest;
import com.company.tickets.user.dto.UpdateUserRequest;
import com.company.tickets.user.dto.UserDto;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {
    private final UserMapper userMapper;
    private final PasswordEncoder encoder;

    public UserService(UserMapper userMapper, PasswordEncoder encoder) {
        this.userMapper = userMapper;
        this.encoder = encoder;
    }

    public PageResult<UserDto> search(String q, String role, Boolean active, int page, int size) {
        int offset = page * size;
        List<UserDto> items = userMapper.search(q, role, active, offset, size).stream()
                .map(UserDto::from).toList();
        long total = userMapper.count(q, role, active);
        return new PageResult<>(items, page, size, total);
    }

    public UserDto get(long id) {
        User u = userMapper.findById(id);
        if (u == null) throw new ApiException(ErrorCode.USER_NOT_FOUND, "User not found");
        return UserDto.from(u);
    }

    public List<UserDto> activeStaff() {
        return userMapper.findActiveStaff().stream().map(UserDto::from).toList();
    }

    @Transactional
    public UserDto create(CreateUserRequest req) {
        if (userMapper.findByUsername(req.username()) != null) {
            throw new ApiException(ErrorCode.USERNAME_TAKEN, "Username already exists");
        }
        if (userMapper.findByEmail(req.email()) != null) {
            throw new ApiException(ErrorCode.EMAIL_TAKEN, "Email already in use");
        }
        User u = new User();
        u.setUsername(req.username());
        u.setEmail(req.email());
        u.setPasswordHash(encoder.encode(req.password()));
        u.setFullName(req.fullName());
        u.setRole(req.role());
        u.setActive(true);
        u.setAutoAssignEnabled(true);
        userMapper.insert(u);
        return UserDto.from(userMapper.findById(u.getId()));
    }

    @Transactional
    public UserDto update(long id, UpdateUserRequest req) {
        User existing = userMapper.findById(id);
        if (existing == null) throw new ApiException(ErrorCode.USER_NOT_FOUND, "User not found");

        if (req.email() != null && !req.email().equals(existing.getEmail())) {
            User other = userMapper.findByEmail(req.email());
            if (other != null && other.getId() != id) {
                throw new ApiException(ErrorCode.EMAIL_TAKEN, "Email already in use");
            }
            existing.setEmail(req.email());
        }
        if (req.fullName() != null) existing.setFullName(req.fullName());
        if (req.role() != null) existing.setRole(req.role());
        if (req.active() != null) existing.setActive(req.active());
        if (req.concurrentThreshold() != null) existing.setConcurrentThreshold(req.concurrentThreshold());
        if (req.autoAssignEnabled() != null) existing.setAutoAssignEnabled(req.autoAssignEnabled());
        userMapper.update(existing);
        return UserDto.from(userMapper.findById(id));
    }

    @Transactional
    public void resetPassword(long id, String newPassword) {
        if (userMapper.findById(id) == null) {
            throw new ApiException(ErrorCode.USER_NOT_FOUND, "User not found");
        }
        userMapper.updatePassword(id, encoder.encode(newPassword));
    }

    @Transactional
    public void changePassword(long id, String currentPassword, String newPassword) {
        User u = userMapper.findById(id);
        if (u == null) throw new ApiException(ErrorCode.USER_NOT_FOUND, "User not found");
        if (!encoder.matches(currentPassword, u.getPasswordHash())) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS, "Current password is incorrect");
        }
        userMapper.updatePassword(id, encoder.encode(newPassword));
    }
}
