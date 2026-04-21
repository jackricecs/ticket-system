-- V1__init.sql: initial schema for the internal IT ticket system.

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    username        VARCHAR(64)  NOT NULL UNIQUE,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(100) NOT NULL,
    full_name       VARCHAR(128) NOT NULL,
    role            VARCHAR(16)  NOT NULL CHECK (role IN ('REQUESTER','IT_STAFF','ADMIN')),
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(64)  NOT NULL UNIQUE,
    description TEXT,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order  INT          NOT NULL DEFAULT 0
);

CREATE TABLE tickets (
    id            BIGSERIAL PRIMARY KEY,
    code          VARCHAR(16)  NOT NULL UNIQUE,
    title         VARCHAR(200) NOT NULL,
    description   TEXT         NOT NULL,
    category_id   BIGINT       NOT NULL REFERENCES categories(id),
    priority      VARCHAR(16)  NOT NULL CHECK (priority IN ('LOW','NORMAL','HIGH','URGENT')),
    status        VARCHAR(16)  NOT NULL CHECK (status IN
                    ('NEW','OPEN','IN_PROGRESS','ON_HOLD','RESOLVED','CLOSED','CANCELLED')),
    requester_id  BIGINT       NOT NULL REFERENCES users(id),
    assignee_id   BIGINT       REFERENCES users(id),
    due_at        TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    resolved_at   TIMESTAMPTZ,
    closed_at     TIMESTAMPTZ
);
CREATE INDEX idx_tickets_status       ON tickets(status);
CREATE INDEX idx_tickets_assignee     ON tickets(assignee_id) WHERE assignee_id IS NOT NULL;
CREATE INDEX idx_tickets_requester    ON tickets(requester_id);
CREATE INDEX idx_tickets_created_at   ON tickets(created_at DESC);
CREATE INDEX idx_tickets_category     ON tickets(category_id);

CREATE TABLE ticket_comments (
    id          BIGSERIAL PRIMARY KEY,
    ticket_id   BIGINT       NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id   BIGINT       NOT NULL REFERENCES users(id),
    body        TEXT         NOT NULL,
    is_internal BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_ticket ON ticket_comments(ticket_id);

CREATE TABLE ticket_history (
    id          BIGSERIAL PRIMARY KEY,
    ticket_id   BIGINT       NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    actor_id    BIGINT       NOT NULL REFERENCES users(id),
    event_type  VARCHAR(32)  NOT NULL,
    field       VARCHAR(32),
    old_value   TEXT,
    new_value   TEXT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_history_ticket ON ticket_history(ticket_id);

CREATE TABLE attachments (
    id             BIGSERIAL PRIMARY KEY,
    ticket_id      BIGINT       NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    comment_id     BIGINT       REFERENCES ticket_comments(id) ON DELETE SET NULL,
    uploader_id    BIGINT       NOT NULL REFERENCES users(id),
    file_path      VARCHAR(512) NOT NULL,
    original_name  VARCHAR(255) NOT NULL,
    size_bytes     BIGINT       NOT NULL,
    mime           VARCHAR(128) NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_attachments_ticket ON attachments(ticket_id);

-- Per-year monotonic sequence used to build the human-readable ticket code (e.g. IT-2026-0042).
CREATE TABLE ticket_code_sequence (
    year       INT          PRIMARY KEY,
    last_value BIGINT       NOT NULL DEFAULT 0
);

CREATE TABLE refresh_tokens (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash    VARCHAR(128) NOT NULL UNIQUE,
    expires_at    TIMESTAMPTZ  NOT NULL,
    revoked       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);
