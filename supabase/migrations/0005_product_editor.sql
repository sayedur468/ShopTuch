
-- ShopTuch: 0005 Product Editor fields

-- 1. PRODUCT INFORMATION
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS vendor text,
  ADD COLUMN IF NOT EXISTS product_type text,
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('draft', 'active', 'archived'));

-- Keep legacy visibility compatible.
UPDATE public.products
SET status = CASE
  WHEN is_active THEN 'active'
  ELSE 'archived'
END;

-- 2. VARIANT INFORMATION
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS barcode text,
  ADD COLUMN IF NOT EXISTS cost_per_item numeric(12,2)
    CHECK (cost_per_item IS NULL OR cost_per_item >= 0),
  ADD COLUMN IF NOT EXISTS weight numeric(12,3)
    CHECK (weight IS NULL OR weight >= 0),
  ADD COLUMN IF NOT EXISTS weight_unit text NOT NULL DEFAULT 'kg',
  ADD COLUMN IF NOT EXISTS requires_shipping boolean NOT NULL DEFAULT true;

-- Barcode should be unique when provided.
CREATE UNIQUE INDEX IF NOT EXISTS
  product_variants_barcode_unique
ON public.product_variants (barcode)
WHERE barcode IS NOT NULL AND btrim(barcode) <> '';

-- 3. PRODUCT MEDIA
ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS media_type text NOT NULL DEFAULT 'image'
    CHECK (media_type IN ('image', 'video')),
  ADD COLUMN IF NOT EXISTS storage_path text;

-- 4. PRODUCT TAG SEARCH
CREATE INDEX IF NOT EXISTS products_tags_gin_idx
ON public.products USING gin (tags);

-- 5. STATUS / LEGACY is_active SYNC
CREATE OR REPLACE FUNCTION public.sync_product_status()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.is_active := (NEW.status = 'active');
    ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      NEW.status := CASE
        WHEN NEW.is_active THEN 'active'
        ELSE 'archived'
      END;
    END IF;
  ELSE
    NEW.is_active := (NEW.status = 'active');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_product_status
ON public.products;

CREATE TRIGGER trg_sync_product_status
BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.sync_product_status();
