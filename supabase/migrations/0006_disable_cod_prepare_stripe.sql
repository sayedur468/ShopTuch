
-- ShopTuch: 0006 Disable COD and prepare secure Stripe checkout
-- Existing orders and payment history remain unchanged.

-- 1. Disable COD and keep Stripe disabled until backend is ready.
UPDATE public.store_settings
SET value = jsonb_set(
  jsonb_set(
    value,
    '{cod_enabled}',
    'false'::jsonb,
    true
  ),
  '{stripe_enabled}',
  'false'::jsonb,
  true
)
WHERE key = 'payments';

-- 2. Prevent new COD orders without modifying historical orders.
CREATE OR REPLACE FUNCTION public.prevent_cod_orders()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_method = 'cod'::public.payment_method THEN
    RAISE EXCEPTION 'Cash on Delivery is permanently disabled.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_cod_orders_trigger
ON public.orders;

CREATE TRIGGER prevent_cod_orders_trigger
BEFORE INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.prevent_cod_orders();

-- 3. Prevent new COD payment records.
CREATE OR REPLACE FUNCTION public.prevent_cod_payment_records()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF lower(trim(NEW.provider)) = 'cod' THEN
    RAISE EXCEPTION 'Cash on Delivery payments are disabled.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_cod_payment_records_trigger
ON public.payments;

CREATE TRIGGER prevent_cod_payment_records_trigger
BEFORE INSERT ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.prevent_cod_payment_records();

-- 4. Disable the old client-callable checkout function.
REVOKE ALL ON FUNCTION public.place_order(
  jsonb,
  text,
  jsonb,
  jsonb,
  uuid,
  text,
  public.payment_method
) FROM PUBLIC, anon, authenticated;

-- Stripe must remain disabled until its Edge Functions,
-- webhook verification and payment confirmation are deployed.
