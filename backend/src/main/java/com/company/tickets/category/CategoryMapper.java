package com.company.tickets.category;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface CategoryMapper {
    List<Category> findAll(@Param("activeOnly") boolean activeOnly);
    Category findById(@Param("id") long id);
    Category findByName(@Param("name") String name);
    void insert(Category category);
    int update(Category category);
}
