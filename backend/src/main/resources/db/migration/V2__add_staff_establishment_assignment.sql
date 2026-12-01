-- Flyway migration V2: Add mandatory establishment assignment for Staff accounts

ALTER TABLE users
    ADD COLUMN establishment_id UUID NULL;

ALTER TABLE users
    ADD CONSTRAINT fk_users_establishment
        FOREIGN KEY (establishment_id) REFERENCES establishments (id);

ALTER TABLE users
    ADD CONSTRAINT chk_users_staff_establishment
        CHECK (role = 'DINER' OR establishment_id IS NOT NULL);

CREATE INDEX idx_users_establishment_role
    ON users (establishment_id, role);
