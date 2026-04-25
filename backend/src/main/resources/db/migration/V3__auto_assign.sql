-- V3__auto_assign.sql: preference-aware auto-assignment.
--
-- 1. staff_preferences (many-to-many: staff <-> category).
-- 2. users.concurrent_threshold  NULL => fall back to app.auto-assign.default-threshold.
-- 3. users.auto_assign_enabled   per-user kill switch. TRUE by default.
--
-- The SYSTEM user is seeded at application startup (see AdminBootstrap), not here,
-- so the password hash stays under the PasswordEncoder's control.

CREATE TABLE staff_preferences (
    user_id     BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id BIGINT       NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, category_id)
);
CREATE INDEX idx_staff_pref_category ON staff_preferences(category_id);

ALTER TABLE users
    ADD COLUMN concurrent_threshold INT,
    ADD COLUMN auto_assign_enabled  BOOLEAN NOT NULL DEFAULT TRUE;
