package com.company.tickets.user;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface UserMapper {
    User findById(@Param("id") long id);
    User findByUsername(@Param("username") String username);
    User findByEmail(@Param("email") String email);

    List<User> search(@Param("q") String query,
                      @Param("role") String role,
                      @Param("active") Boolean active,
                      @Param("offset") int offset,
                      @Param("limit") int limit);

    long count(@Param("q") String query,
               @Param("role") String role,
               @Param("active") Boolean active);

    void insert(User user);

    int update(User user);

    int updatePassword(@Param("id") long id, @Param("passwordHash") String passwordHash);

    int setActive(@Param("id") long id, @Param("active") boolean active);

    List<User> findActiveStaff();
}
