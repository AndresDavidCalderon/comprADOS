BEGIN;

DO $enum$
BEGIN
    CREATE TYPE product_variant_kind AS ENUM ('color', 'name', 'none');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END;
$enum$;

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS variant_kind product_variant_kind;

ALTER TABLE products
    ALTER COLUMN variant_kind TYPE product_variant_kind
    USING variant_kind::text::product_variant_kind;

DO $migration$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'product_variants'
          AND column_name = 'variant_type'
    ) THEN
        EXECUTE $sql$
            UPDATE products AS product
            SET variant_kind = CASE
                WHEN variant_summary.variant_count < 2 THEN 'none'::product_variant_kind
                WHEN variant_summary.all_colors THEN 'color'::product_variant_kind
                ELSE 'name'::product_variant_kind
            END
            FROM (
                SELECT
                    product_id,
                    COUNT(*) AS variant_count,
                    BOOL_AND(variant_type ~ '^#[0-9A-Fa-f]{6}$') AS all_colors
                FROM product_variants
                GROUP BY product_id
            ) AS variant_summary
            WHERE product.id = variant_summary.product_id
              AND product.variant_kind IS NULL
        $sql$;
    END IF;
END;
$migration$;

UPDATE products
SET variant_kind = 'none'
WHERE variant_kind IS NULL;

UPDATE product_variants AS variant
SET color_data = NULL
FROM products AS product
WHERE product.id = variant.product_id
  AND product.variant_kind <> 'color';

UPDATE product_variants
SET color_data = NULL
WHERE color_data IS NOT NULL
  AND (
      jsonb_typeof(color_data) IS DISTINCT FROM 'array'
      OR EXISTS (
          SELECT 1
          FROM jsonb_array_elements_text(
              CASE
                  WHEN jsonb_typeof(color_data) = 'array' THEN color_data
                  ELSE '[]'::jsonb
              END
          ) AS color(value)
          WHERE value IS NULL OR value !~ '^#[0-9A-Fa-f]{6}$'
      )
  );

ALTER TABLE products
    ALTER COLUMN variant_kind SET DEFAULT 'none';

ALTER TABLE product_variants
    DROP COLUMN IF EXISTS variant_type;

COMMIT;
