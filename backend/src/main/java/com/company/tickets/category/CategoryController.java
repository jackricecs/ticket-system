package com.company.tickets.category;

import com.company.tickets.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class CategoryController {
    private final CategoryService service;

    public CategoryController(CategoryService service) {
        this.service = service;
    }

    // Any authenticated user can see categories (they need them to create tickets).
    @GetMapping("/categories")
    public ApiResponse<List<CategoryDto>> listActive() {
        return ApiResponse.ok(service.list(true));
    }

    @GetMapping("/admin/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<CategoryDto>> listAll() {
        return ApiResponse.ok(service.list(false));
    }

    @PostMapping("/admin/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CategoryDto>> create(@Valid @RequestBody CategoryRequest req) {
        return ResponseEntity.status(201).body(ApiResponse.ok(service.create(req)));
    }

    @PatchMapping("/admin/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<CategoryDto> update(@PathVariable long id, @Valid @RequestBody CategoryRequest req) {
        return ApiResponse.ok(service.update(id, req));
    }
}
