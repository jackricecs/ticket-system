package com.company.tickets.config;

import com.company.tickets.user.User;
import com.company.tickets.user.UserMapper;
import com.company.tickets.user.UserRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.UUID;

@Configuration
public class AdminBootstrap {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    public static final String SYSTEM_USERNAME = "system";

    @Bean
    public ApplicationRunner bootstrapAdmin(UserMapper userMapper, PasswordEncoder encoder) {
        return args -> {
            if (userMapper.findByUsername("admin") == null) {
                String password = System.getenv().getOrDefault("APP_BOOTSTRAP_ADMIN_PASSWORD", "change-me-now");
                User u = new User();
                u.setUsername("admin");
                u.setEmail("admin@company.local");
                u.setFullName("System Administrator");
                u.setRole(UserRole.ADMIN.name());
                u.setActive(true);
                u.setAutoAssignEnabled(true);
                u.setPasswordHash(encoder.encode(password));
                userMapper.insert(u);
                log.warn("Bootstrap admin user created. Username=admin. Change the password immediately.");
            }

            if (userMapper.findByUsername(SYSTEM_USERNAME) == null) {
                User sys = new User();
                sys.setUsername(SYSTEM_USERNAME);
                sys.setEmail("system@localhost");
                sys.setFullName("System");
                sys.setRole(UserRole.ADMIN.name());
                sys.setActive(false);
                sys.setAutoAssignEnabled(false);
                sys.setPasswordHash(encoder.encode(UUID.randomUUID().toString()));
                userMapper.insert(sys);
                log.info("System actor user created (id={}). Used to attribute auto-assign events.", sys.getId());
            }
        };
    }
}
