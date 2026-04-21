package com.company.tickets.category;

public record CategoryDto(
        long id,
        String name,
        String description,
        boolean active,
        int sortOrder
) {
    public static CategoryDto from(Category c) {
        return new CategoryDto(c.getId(), c.getName(), c.getDescription(), c.isActive(), c.getSortOrder());
    }
}
