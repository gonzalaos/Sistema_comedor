-- Flyway migration V5: Create dish images, dishes, and dish ingredients tables

CREATE TABLE dish_images (
    id UUID PRIMARY KEY,
    content_type VARCHAR(32) NOT NULL,
    size_bytes BIGINT NOT NULL,
    data BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_dish_images_content_type CHECK (
        content_type IN ('image/jpeg', 'image/png', 'image/webp')
    ),
    CONSTRAINT chk_dish_images_size_bytes CHECK (
        size_bytes > 0 AND size_bytes <= 5242880
    )
);

CREATE TABLE dishes (
    id UUID PRIMARY KEY,
    establishment_id UUID NOT NULL,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    photo_image_id UUID,
    status VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT fk_dishes_establishment FOREIGN KEY (establishment_id)
        REFERENCES establishments (id) ON DELETE CASCADE,
    CONSTRAINT fk_dishes_photo_image FOREIGN KEY (photo_image_id)
        REFERENCES dish_images (id) ON DELETE SET NULL,
    CONSTRAINT chk_dishes_name_not_blank CHECK (char_length(trim(name)) > 0),
    CONSTRAINT chk_dishes_description_not_blank CHECK (char_length(trim(description)) > 0),
    CONSTRAINT chk_dishes_status CHECK (
        status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'NEEDS_CORRECTION')
    )
);

CREATE UNIQUE INDEX uq_dishes_establishment_lower_name
    ON dishes (establishment_id, LOWER(TRIM(name)));

CREATE INDEX idx_dishes_establishment_status
    ON dishes (establishment_id, status, updated_at DESC);

CREATE TABLE dish_ingredients (
    id UUID PRIMARY KEY,
    dish_id UUID NOT NULL,
    ingredient_id UUID NOT NULL,
    quantity NUMERIC(14, 3) NOT NULL,
    CONSTRAINT fk_dish_ingredients_dish FOREIGN KEY (dish_id)
        REFERENCES dishes (id) ON DELETE CASCADE,
    CONSTRAINT fk_dish_ingredients_ingredient FOREIGN KEY (ingredient_id)
        REFERENCES ingredients (id) ON DELETE RESTRICT,
    CONSTRAINT chk_dish_ingredients_quantity CHECK (quantity > 0),
    CONSTRAINT uq_dish_ingredients_dish_ingredient UNIQUE (dish_id, ingredient_id)
);

CREATE INDEX idx_dish_ingredients_dish
    ON dish_ingredients (dish_id);

CREATE INDEX idx_dish_ingredients_ingredient
    ON dish_ingredients (ingredient_id);
