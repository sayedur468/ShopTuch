
-- ShopTuch: 0003 Trusted Checkout Functions
-- Database controls all prices, stock and order totals.

-- 1. COUPON VALIDATION

create or replace function public.validate_coupon(
  p_code text,
  p_subtotal numeric
)
returns table (coupon_id uuid, discount numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.coupons%rowtype;
  d numeric;
begin
  if p_code is null or length(trim(p_code)) = 0 then
    raise exception 'Coupon code is required';
  end if;

  if p_subtotal is null or p_subtotal <= 0 then
    raise exception 'Invalid subtotal';
  end if;

  select *
  into c
  from public.coupons
  where upper(code) = upper(trim(p_code))
    and is_active
    and (starts_at is null or starts_at <= now())
    and (expires_at is null or expires_at > now())
    and (max_uses is null or used_count < max_uses)
  order by created_at
  limit 1
  for update;

  if not found then
    raise exception 'Invalid or expired coupon';
  end if;

  if p_subtotal < c.min_subtotal then
    raise exception 'Minimum order amount not reached';
  end if;

  if c.type = 'percent' then
    if c.value <= 0 or c.value > 100 then
      raise exception 'Invalid coupon discount';
    end if;
    d := round(p_subtotal * c.value / 100, 2);
  else
    if c.value <= 0 then
      raise exception 'Invalid coupon discount';
    end if;
    d := least(c.value, p_subtotal);
  end if;

  return query
  select c.id, least(d, p_subtotal);
end;
$$;


-- 2. SECURE ORDER PLACEMENT

create or replace function public.place_order(
  p_items jsonb,
  p_guest_email text,
  p_shipping_address jsonb,
  p_billing_address jsonb,
  p_shipping_method_id uuid,
  p_coupon_code text,
  p_payment_method public.payment_method
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.orders%rowtype;
  v_item jsonb;
  v_line record;
  v_var record;

  v_qty integer;
  v_price numeric;

  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_ship numeric := 0;
  v_tax numeric := 0;

  v_coupon_id uuid;
  v_method public.shipping_methods%rowtype;
  v_tax_cfg jsonb;
  v_pay_cfg jsonb;

  v_currency char(3);
  v_country text;
  v_item_count integer;
  v_address jsonb;
begin

  -- GUEST EMAIL

  if v_uid is null then
    if p_guest_email is null
       or p_guest_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      raise exception 'A valid email is required';
    end if;
  end if;


  -- CART VALIDATION

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Invalid cart';
  end if;

  v_item_count := jsonb_array_length(p_items);

  if v_item_count < 1 or v_item_count > 50 then
    raise exception 'Cart is empty or too large';
  end if;

  -- Validate every item before combining duplicate variants.

  for v_item in
    select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object'
       or coalesce(v_item->>'variant_id', '') !~
       '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
       or coalesce(v_item->>'quantity', '') !~ '^[0-9]+$' then
      raise exception 'Invalid cart item';
    end if;

    v_qty := (v_item->>'quantity')::integer;

    if v_qty < 1 or v_qty > 99 then
      raise exception 'Invalid item quantity';
    end if;
  end loop;


  -- ADDRESS VALIDATION

  if p_shipping_address is null
     or jsonb_typeof(p_shipping_address) <> 'object'
     or coalesce(trim(p_shipping_address->>'full_name'), '') = ''
     or coalesce(trim(p_shipping_address->>'line1'), '') = ''
     or coalesce(trim(p_shipping_address->>'city'), '') = ''
     or upper(coalesce(trim(p_shipping_address->>'country_code'), '')) !~ '^[A-Z]{2}$' then
    raise exception 'Valid shipping address is required';
  end if;

  if p_billing_address is not null
     and jsonb_typeof(p_billing_address) <> 'object' then
    raise exception 'Invalid billing address';
  end if;

  v_address := coalesce(p_billing_address, p_shipping_address);


  -- PAYMENT METHOD VALIDATION

  if p_payment_method is null then
    raise exception 'Payment method is required';
  end if;

  select value
  into v_pay_cfg
  from public.store_settings
  where key = 'payments';

  if p_payment_method = 'cod'
     and coalesce((v_pay_cfg->>'cod_enabled')::boolean, false) = false then
    raise exception 'Cash on delivery is not available';
  end if;

  if p_payment_method = 'stripe'
     and coalesce((v_pay_cfg->>'stripe_enabled')::boolean, false) = false then
    raise exception 'Online card payment is not available';
  end if;


  -- SHIPPING METHOD

  v_country := upper(trim(p_shipping_address->>'country_code'));

  select *
  into v_method
  from public.shipping_methods
  where id = p_shipping_method_id
    and is_active
    and (
      cardinality(country_codes) = 0
      or v_country = any(country_codes)
    );

  if not found then
    raise exception 'Shipping method not available';
  end if;

  if v_method.fee < 0 then
    raise exception 'Invalid shipping fee';
  end if;


  -- CREATE ORDER

  insert into public.orders (
    user_id,
    guest_email,
    payment_method,
    currency,
    shipping_address,
    billing_address,
    shipping_method_id
  )
  values (
    v_uid,
    case when v_uid is null then lower(trim(p_guest_email)) end,
    p_payment_method,
    'USD',
    p_shipping_address,
    v_address,
    v_method.id
  )
  returning * into v_order;


  -- PROCESS VARIANTS IN DETERMINISTIC ORDER
  -- This reduces inventory deadlock risk.

  for v_line in
    select
      x.variant_id,
      sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items)
      as x(variant_id uuid, quantity integer)
    group by x.variant_id
    order by x.variant_id
  loop

    v_qty := v_line.quantity;

    if v_qty < 1 or v_qty > 99 then
      raise exception 'Invalid combined item quantity';
    end if;

    select
      v.id,
      v.sku,
      v.size,
      v.color,
      v.price_override,
      p.name,
      p.regular_price,
      p.sale_price,
      p.currency,
      i.quantity as stock
    into v_var
    from public.product_variants v
    join public.products p
      on p.id = v.product_id
     and p.is_active
    join public.inventory i
      on i.variant_id = v.id
    where v.id = v_line.variant_id
      and v.is_active
    for update of i;

    if not found then
      raise exception 'A product is no longer available';
    end if;

    if v_var.stock < v_qty then
      raise exception 'Not enough stock for %', v_var.name;
    end if;

    v_price := coalesce(
      v_var.price_override,
      v_var.sale_price,
      v_var.regular_price
    );

    if v_price is null or v_price < 0 then
      raise exception 'Invalid product price';
    end if;

    -- All products must use the same currency.

    if v_currency is null then
      v_currency := v_var.currency;
    elsif v_currency <> v_var.currency then
      raise exception 'Products with different currencies cannot be ordered together';
    end if;

    if v_currency is null then
      raise exception 'Product currency is missing';
    end if;

    -- Deduct stock atomically.

    update public.inventory
    set quantity = quantity - v_qty
    where variant_id = v_var.id;

    insert into public.order_items (
      order_id,
      variant_id,
      product_name,
      sku,
      size,
      color,
      unit_price,
      quantity,
      line_total
    )
    values (
      v_order.id,
      v_var.id,
      v_var.name,
      v_var.sku,
      v_var.size,
      v_var.color,
      v_price,
      v_qty,
      v_price * v_qty
    );

    v_subtotal := v_subtotal + (v_price * v_qty);

  end loop;


  if v_currency is null then
    raise exception 'No valid products in cart';
  end if;


  -- COUPON

  if p_coupon_code is not null
     and length(trim(p_coupon_code)) > 0 then

    select coupon_id, discount
    into v_coupon_id, v_discount
    from public.validate_coupon(p_coupon_code, v_subtotal);

    update public.coupons
    set used_count = coalesce(used_count, 0) + 1
    where id = v_coupon_id;

    insert into public.coupon_redemptions (
      coupon_id,
      order_id,
      user_id,
      discount_amount
    )
    values (
      v_coupon_id,
      v_order.id,
      v_uid,
      v_discount
    );

  end if;


  -- SHIPPING TOTAL

  v_ship := case
    when v_method.free_threshold is not null
     and v_subtotal - v_discount >= v_method.free_threshold
    then 0
    else v_method.fee
  end;


  -- TAX

  select value
  into v_tax_cfg
  from public.store_settings
  where key = 'tax';

  if coalesce((v_tax_cfg->>'enabled')::boolean, false) then
    v_tax := round(
      (v_subtotal - v_discount)
      * coalesce((v_tax_cfg->>'rate_percent')::numeric, 0) / 100,
      2
    );
  end if;

  if v_tax < 0 then
    raise exception 'Invalid tax configuration';
  end if;


  -- FINAL TOTALS

  update public.orders
  set
    subtotal = v_subtotal,
    discount_total = v_discount,
    shipping_total = v_ship,
    tax_total = v_tax,
    grand_total = v_subtotal - v_discount + v_ship + v_tax,
    currency = v_currency,
    coupon_id = v_coupon_id
  where id = v_order.id
  returning * into v_order;


  -- PAYMENT RECORD

  insert into public.payments (
    order_id,
    provider,
    amount,
    currency,
    status
  )
  values (
    v_order.id,
    p_payment_method::text,
    v_order.grand_total,
    v_order.currency,
    case
      when p_payment_method = 'cod' then 'unpaid'
      else 'pending'
    end::public.payment_status
  );


  -- RESPONSE

  return jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'grand_total', v_order.grand_total,
    'currency', v_order.currency,
    'tracking_token', v_order.tracking_token
  );

end;
$$;


-- 3. SECURE ORDER TRACKING

create or replace function public.track_order(
  p_order_number text,
  p_token uuid
)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'order_number', o.order_number,
    'status', o.status,
    'payment_status', o.payment_status,
    'created_at', o.created_at,
    'shipment', (
      select to_jsonb(s) - 'order_id'
      from public.shipments s
      where s.order_id = o.id
      limit 1
    )
  )
  from public.orders o
  where o.order_number = p_order_number
    and o.tracking_token = p_token;
$$;


-- 4. FUNCTION PERMISSIONS

revoke all on function
  public.place_order(jsonb, text, jsonb, jsonb, uuid, text, public.payment_method),
  public.validate_coupon(text, numeric),
  public.track_order(text, uuid)
from public;

revoke all on function
  public.validate_coupon(text, numeric)
from anon, authenticated;

grant execute on function
  public.place_order(jsonb, text, jsonb, jsonb, uuid, text, public.payment_method),
  public.track_order(text, uuid)
to anon, authenticated;

