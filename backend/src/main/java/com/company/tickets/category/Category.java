package com.company.tickets.category;

import lombok.Data;

@Data
public class Category {
    private Long id;
    private String name;
    private String description;
    private boolean active;
    private int sortOrder;
}
