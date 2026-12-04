-- Flyway migration V4: Create ingredient inventory and FIFO batch tables

CREATE TABLE ingredients (
    id UUID PRIMARY KEY,
    establishment_id UUID NOT NULL,
    name VARCHAR(120) NOT NULL,
    unit VARCHAR(16) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT fk_ingredients_establishment FOREIGN KEY (establishment_id)
        REFERENCES establishments (id) ON DELETE CASCADE,
    CONSTRAINT chk_ingredients_name_not_blank CHECK (char_length(trim(name)) > 0),
    CONSTRAINT chk_ingredients_unit CHECK (
        unit IN ('GRAM', 'KILOGRAM', 'MILLILITER', 'LITER', 'UNIT')
    ),
    CONSTRAINT chk_ingredients_status CHECK (
        status IN ('ACTIVE', 'DISCONTINUED')
    )
);

CREATE UNIQUE INDEX uq_ingredients_establishment_lower_name
    ON ingredients (establishment_id, LOWER(name));

CREATE INDEX idx_ingredients_establishment_status
    ON ingredients (establishment_id, status, name);

CREATE TABLE ingredient_batches (
    id UUID PRIMARY KEY,
    ingredient_id UUID NOT NULL,
    initial_quantity NUMERIC(14, 3) NOT NULL,
    remaining_quantity NUMERIC(14, 3) NOT NULL,
    unit_cost NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT fk_ingredient_batches_ingredient FOREIGN KEY (ingredient_id)
        REFERENCES ingredients (id) ON DELETE CASCADE,
    CONSTRAINT chk_batch_quantities CHECK (
        initial_quantity > 0
        AND remaining_quantity >= 0
        AND remaining_quantity <= initial_quantity
    ),
    CONSTRAINT chk_batch_unit_cost CHECK (unit_cost > 0)
);

CREATE INDEX idx_ingredient_batches_fifo
    ON ingredient_batches (ingredient_id, created_at ASC, id ASC);
