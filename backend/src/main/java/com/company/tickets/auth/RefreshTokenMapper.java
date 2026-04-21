package com.company.tickets.auth;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface RefreshTokenMapper {
    void insert(RefreshToken token);

    RefreshToken findByHash(@Param("tokenHash") String tokenHash);

    int revoke(@Param("id") long id);

    int revokeAllForUser(@Param("userId") long userId);
}
