-- Migration 12 — Avis déposés en boutique physique
-- À exécuter dans Supabase > SQL Editor.

ALTER TABLE product_reviews
  ALTER COLUMN product_id DROP NOT NULL,
  ALTER COLUMN customer_email DROP NOT NULL;

ALTER TABLE product_reviews
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'online'
  CHECK (source IN ('online', 'store'));

ALTER TABLE product_reviews
  DROP CONSTRAINT IF EXISTS product_reviews_source_fields_check,
  ADD CONSTRAINT product_reviews_source_fields_check CHECK (
    (source = 'online' AND product_id IS NOT NULL AND customer_email IS NOT NULL)
    OR (
      source = 'store'
      AND customer_email IS NULL
      AND customer_name IS NOT NULL
      AND length(trim(customer_name)) > 0
      AND comment IS NOT NULL
      AND length(trim(comment)) > 0
    )
  );

DROP POLICY IF EXISTS "Anyone can submit a review" ON product_reviews;
CREATE POLICY "Anyone can submit an online review"
  ON product_reviews FOR INSERT
  WITH CHECK (status = 'pending' AND source = 'online');
