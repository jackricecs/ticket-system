package com.company.tickets.user;

import com.company.tickets.common.ApiResponse;
import com.company.tickets.common.PageResult;
import com.company.tickets.security.CurrentUser;
import com.company.tickets.user.dto.ChangePasswordRequest;
import com.company.tickets.user.dto.CreateUserRequest;
import com.company.tickets.user.dto.ResetPasswordRequest;
import com.company.tickets.user.dto.UpdateUserRequest;
import com.company.tickets.user.dto.UserDto;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<UserDto>> list(@RequestParam(required = false) String q,
                                           @RequestParam(required = false) String role,
                                           @RequestParam(required = false) Boolean active,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size) {
        int capped = Math.min(Math.max(size, 1), 100);
        PageResult<UserDto> res = userService.search(q, role, active, Math.max(page, 0), capped);
        return ApiResponse.ok(res.items(), res.toMeta());
    }

    @GetMapping("/admin/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<UserDto> get(@PathVariable long id) {
        return ApiResponse.ok(userService.get(id));
    }

    @PostMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDto>> create(@Valid @RequestBody CreateUserRequest req) {
        return ResponseEntity.status(201).body(ApiResponse.ok(userService.create(req)));
    }

    @PatchMapping("/admin/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<UserDto> update(@PathVariable long id, @Valid @RequestBody UpdateUserRequest req) {
        return ApiResponse.ok(userService.update(id, req));
    }

    @PostMapping("/admin/users/{id}/password-reset")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> resetPassword(@PathVariable long id, @Valid @RequestBody ResetPasswordRequest req) {
        userService.resetPassword(id, req.newPassword());
        return ApiResponse.ok(null);
    }

    @GetMapping("/users/staff")
    @PreAuthorize("hasAnyRole('IT_STAFF', 'ADMIN')")
    public ApiResponse<List<UserDto>> staff() {
        return ApiResponse.ok(userService.activeStaff());
    }

    @PostMapping("/me/password")
    public ApiResponse<Void> changeOwnPassword(@Valid @RequestBody ChangePasswordRequest req) {
        userService.changePassword(CurrentUser.require().id(), req.currentPassword(), req.newPassword());
        return ApiResponse.ok(null);
    }
}
