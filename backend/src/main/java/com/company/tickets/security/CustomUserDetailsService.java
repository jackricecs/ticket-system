package com.company.tickets.security;

import com.company.tickets.user.User;
import com.company.tickets.user.UserMapper;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {
    private final UserMapper userMapper;

    public CustomUserDetailsService(UserMapper userMapper) {
        this.userMapper = userMapper;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User u = userMapper.findByUsername(username);
        if (u == null) {
            throw new UsernameNotFoundException("User not found: " + username);
        }
        return new UserPrincipal(u.getId(), u.getUsername(), u.getPasswordHash(), u.getRole(), u.isActive());
    }

    public UserPrincipal loadById(long id) {
        User u = userMapper.findById(id);
        if (u == null) {
            throw new UsernameNotFoundException("User not found: " + id);
        }
        return new UserPrincipal(u.getId(), u.getUsername(), u.getPasswordHash(), u.getRole(), u.isActive());
    }
}
