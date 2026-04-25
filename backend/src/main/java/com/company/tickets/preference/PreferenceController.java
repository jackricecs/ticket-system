package com.company.tickets.preference;

import com.company.tickets.common.ApiResponse;
import com.company.tickets.preference.dto.PreferencesRequest;
import com.company.tickets.preference.dto.PreferencesResponse;
import com.company.tickets.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class PreferenceController {
    private final PreferenceService preferenceService;

    public PreferenceController(PreferenceService preferenceService) {
        this.preferenceService = preferenceService;
    }

    @GetMapping("/me/preferences")
    @PreAuthorize("hasAnyRole('IT_STAFF', 'ADMIN')")
    public ApiResponse<PreferencesResponse> myPreferences() {
        return ApiResponse.ok(preferenceService.getResponse(CurrentUser.require().id()));
    }

    @PutMapping("/me/preferences")
    @PreAuthorize("hasAnyRole('IT_STAFF', 'ADMIN')")
    public ApiResponse<PreferencesResponse> updateMyPreferences(@Valid @RequestBody PreferencesRequest req) {
        return ApiResponse.ok(
                preferenceService.replacePreferences(CurrentUser.require().id(), req.categoryIds()));
    }

    @GetMapping("/admin/staff/{userId}/preferences")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PreferencesResponse> staffPreferences(@PathVariable long userId) {
        return ApiResponse.ok(preferenceService.getResponse(userId));
    }

    @PutMapping("/admin/staff/{userId}/preferences")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PreferencesResponse> updateStaffPreferences(@PathVariable long userId,
                                                                   @Valid @RequestBody PreferencesRequest req) {
        return ApiResponse.ok(preferenceService.replacePreferences(userId, req.categoryIds()));
    }
}
