-- V2__seed.sql: seed default categories.
-- The bootstrap admin user is created at application startup by AdminBootstrap
-- (reads APP_BOOTSTRAP_ADMIN_PASSWORD env var) so the password hash is not pinned here.

INSERT INTO categories (name, description, sort_order) VALUES
    ('Hardware', 'Laptops, monitors, peripherals, printers', 10),
    ('Network', 'WiFi, VPN, connectivity, switches', 20),
    ('Account',  'Account creation, password reset, access requests', 30),
    ('Software', 'Application install, licensing, bugs', 40),
    ('Other',    'Anything not covered by the above', 90)
ON CONFLICT (name) DO NOTHING;
