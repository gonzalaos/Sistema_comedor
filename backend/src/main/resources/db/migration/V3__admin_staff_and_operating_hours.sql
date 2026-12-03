-- Flyway migration V3: Add establishment slug, timezone, weekly operating hours, and staff profile fields

ALTER TABLE establishments
    ADD COLUMN slug VARCHAR(120) NULL;

ALTER TABLE establishments
    ADD COLUMN timezone VARCHAR(64) NOT NULL DEFAULT 'America/Argentina/Buenos_Aires';

WITH base_slugs AS (
    SELECT
        id,
        COALESCE(
            NULLIF(trim(both '-' FROM regexp_replace(lower(trim(normalized_name)), '[^a-z0-9]+', '-', 'g')), ''),
            'comedor'
        ) AS base_slug,
        row_number() OVER (
            PARTITION BY COALESCE(
                NULLIF(trim(both '-' FROM regexp_replace(lower(trim(normalized_name)), '[^a-z0-9]+', '-', 'g')), ''),
                'comedor'
            )
            ORDER BY created_at ASC, id ASC
        ) AS seq_num
    FROM establishments
)
UPDATE establishments e
SET slug = CASE
    WHEN b.seq_num = 1 THEN left(b.base_slug, 120)
    ELSE left(b.base_slug, 108) || '-' || b.seq_num::text
END
FROM base_slugs b
WHERE e.id = b.id
  AND e.slug IS NULL;

ALTER TABLE establishments
    ALTER COLUMN slug SET NOT NULL;

ALTER TABLE establishments
    ADD CONSTRAINT uk_establishments_slug UNIQUE (slug);

CREATE TABLE establishment_operating_hours (
    id UUID PRIMARY KEY,
    establishment_id UUID NOT NULL,
    day_of_week VARCHAR(12) NOT NULL,
    is_open BOOLEAN NOT NULL,
    open_time TIME NULL,
    close_time TIME NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT fk_operating_hours_establishment FOREIGN KEY (establishment_id)
        REFERENCES establishments (id) ON DELETE CASCADE,
    CONSTRAINT uk_operating_hours_est_day UNIQUE (establishment_id, day_of_week),
    CONSTRAINT chk_operating_hours_day CHECK (
        day_of_week IN ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')
    ),
    CONSTRAINT chk_operating_hours_range CHECK (
        (is_open = FALSE AND open_time IS NULL AND close_time IS NULL)
        OR (is_open = TRUE AND open_time IS NOT NULL AND close_time IS NOT NULL AND open_time < close_time)
    )
);

CREATE INDEX idx_operating_hours_establishment
    ON establishment_operating_hours (establishment_id);

INSERT INTO establishment_operating_hours (
    id,
    establishment_id,
    day_of_week,
    is_open,
    open_time,
    close_time,
    created_at,
    updated_at
)
SELECT
    md5(e.id::text || ':' || d.day_of_week)::uuid,
    e.id,
    d.day_of_week,
    e.open,
    CASE WHEN e.open THEN TIME '00:00:00' ELSE NULL END,
    CASE WHEN e.open THEN TIME '23:59:59' ELSE NULL END,
    NOW(),
    NOW()
FROM establishments e
CROSS JOIN (
    VALUES
        ('MONDAY'),
        ('TUESDAY'),
        ('WEDNESDAY'),
        ('THURSDAY'),
        ('FRIDAY'),
        ('SATURDAY'),
        ('SUNDAY')
) AS d(day_of_week);

ALTER TABLE users
    ADD COLUMN first_name VARCHAR(80) NULL;

ALTER TABLE users
    ADD COLUMN last_name VARCHAR(80) NULL;

ALTER TABLE users
    ADD COLUMN contact_email VARCHAR(254) NULL;

UPDATE users
SET
    first_name = COALESCE(
        first_name,
        CASE
            WHEN role = 'ADMIN' THEN 'Lucía'
            WHEN role = 'CHEF' THEN 'Carlos'
            WHEN role = 'COUNTER_MANAGER' THEN 'Ana'
            ELSE 'Personal'
        END
    ),
    last_name = COALESCE(
        last_name,
        CASE
            WHEN role = 'ADMIN' THEN 'Fernández'
            WHEN role = 'CHEF' THEN 'Gómez'
            WHEN role = 'COUNTER_MANAGER' THEN 'López'
            ELSE 'Comedor'
        END
    ),
    contact_email = COALESCE(
        contact_email,
        CASE
            WHEN email = 'admin.dev@comedor.local' THEN 'lucia.fernandez.personal@dev.local'
            WHEN email = 'chef.dev@comedor.local' THEN 'carlos.gomez.personal@dev.local'
            WHEN email = 'counter.dev@comedor.local' THEN 'ana.lopez.personal@dev.local'
            ELSE 'staff-' || replace(id::text, '-', '') || '@personal.local'
        END
    )
WHERE role <> 'DINER'
  AND (first_name IS NULL OR last_name IS NULL OR contact_email IS NULL);

CREATE UNIQUE INDEX uk_users_staff_contact_email
    ON users (contact_email)
    WHERE contact_email IS NOT NULL;

ALTER TABLE users
    ADD CONSTRAINT chk_users_staff_profile CHECK (
        role = 'DINER'
        OR (first_name IS NOT NULL AND last_name IS NOT NULL AND contact_email IS NOT NULL)
    );
