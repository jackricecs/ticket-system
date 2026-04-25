package com.company.tickets.preference;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface StaffPreferenceMapper {

    List<Long> findCategoryIdsByUser(@Param("userId") long userId);

    List<Long> findUserIdsByCategory(@Param("categoryId") long categoryId);

    void insert(@Param("userId") long userId, @Param("categoryId") long categoryId);

    int deleteByUser(@Param("userId") long userId);
}
