package com.company.tickets.category;

import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {
    private final CategoryMapper mapper;

    public CategoryService(CategoryMapper mapper) {
        this.mapper = mapper;
    }

    public List<CategoryDto> list(boolean activeOnly) {
        return mapper.findAll(activeOnly).stream().map(CategoryDto::from).toList();
    }

    public Category requireById(long id) {
        Category c = mapper.findById(id);
        if (c == null) throw new ApiException(ErrorCode.CATEGORY_NOT_FOUND, "Category not found");
        return c;
    }

    @Transactional
    public CategoryDto create(CategoryRequest req) {
        if (mapper.findByName(req.name()) != null) {
            throw new ApiException(ErrorCode.CONFLICT, "Category name already exists");
        }
        Category c = new Category();
        c.setName(req.name());
        c.setDescription(req.description());
        c.setActive(req.active() == null ? true : req.active());
        c.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        mapper.insert(c);
        return CategoryDto.from(c);
    }

    @Transactional
    public CategoryDto update(long id, CategoryRequest req) {
        Category existing = requireById(id);
        if (!existing.getName().equals(req.name())) {
            Category other = mapper.findByName(req.name());
            if (other != null && other.getId() != id) {
                throw new ApiException(ErrorCode.CONFLICT, "Category name already exists");
            }
        }
        existing.setName(req.name());
        existing.setDescription(req.description());
        if (req.active() != null) existing.setActive(req.active());
        if (req.sortOrder() != null) existing.setSortOrder(req.sortOrder());
        mapper.update(existing);
        return CategoryDto.from(existing);
    }
}
