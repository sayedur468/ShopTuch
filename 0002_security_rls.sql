
-- ShopTuch: 0002 role helpers, RLS policies, audit, storage

-- 1. ROLE HELPERS

create or replace function has_role(_role app_role)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = _role
  );
$$;

create or replace function is_staff()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid()
  );
$$;

create or replace function can_manage(_area text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles r
    where r.user_id = auth.uid()
    and (
      r.role = 'super_admin'
      or r.role = 'store_manager'
      or (r.role = 'product_manager' and _area in ('catalog','content'))
      or (r.role = 'order_manager' and _area in ('orders','customers'))
    )
  );
$$;


-- 2. ENABLE ROW LEVEL SECURITY

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','user_roles','addresses','categories','products',
    'product_images','product_variants','inventory','carts',
    'cart_items','wishlists','wishlist_items','shipping_methods',
    'coupons','orders','order_items','payments','shipments',
    'coupon_redemptions','reviews','newsletter_subscribers',
    'banners','store_settings','audit_logs'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;


-- 3. PROFILES

create policy profiles_own_read
on public.profiles for select
using (id = auth.uid() or can_manage('customers'));

create policy profiles_own_update
on public.profiles for update
using (id = auth.uid())
with check (id = auth.uid());


-- 4. USER ROLES

create policy roles_read
on public.user_roles for select
using (user_id = auth.uid() or has_role('super_admin'));

create policy roles_write
on public.user_roles for all
using (has_role('super_admin'))
with check (has_role('super_admin'));


-- 5. ADDRESSES

create policy addr_own
on public.addresses for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy addr_staff_read
on public.addresses for select
using (can_manage('orders'));


-- 6. PUBLIC CATALOG

create policy cat_read
on public.categories for select
using (is_active or can_manage('catalog'));

create policy cat_write
on public.categories for all
using (can_manage('catalog'))
with check (can_manage('catalog'));

create policy prod_read
on public.products for select
using (is_active or can_manage('catalog'));

create policy prod_write
on public.products for all
using (can_manage('catalog'))
with check (can_manage('catalog'));

create policy img_read
on public.product_images for select
using (true);

create policy img_write
on public.product_images for all
using (can_manage('catalog'))
with check (can_manage('catalog'));

create policy var_read
on public.product_variants for select
using (is_active or can_manage('catalog'));

create policy var_write
on public.product_variants for all
using (can_manage('catalog'))
with check (can_manage('catalog'));

-- Inventory quantities are staff-only.
-- Checkout functions access inventory securely.

create policy inv_read
on public.inventory for select
using (can_manage('catalog'));

create policy inv_write
on public.inventory for all
using (can_manage('catalog'))
with check (can_manage('catalog'));


-- 7. CART & WISHLIST

create policy cart_own
on public.carts for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy cartitem_own
on public.cart_items for all
using (
  exists (
    select 1 from public.carts c
    where c.id = cart_id and c.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.carts c
    where c.id = cart_id and c.user_id = auth.uid()
  )
);

create policy wl_own
on public.wishlists for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy wli_own
on public.wishlist_items for all
using (
  exists (
    select 1 from public.wishlists w
    where w.id = wishlist_id and w.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.wishlists w
    where w.id = wishlist_id and w.user_id = auth.uid()
  )
);


-- 8. SHIPPING & COUPONS

create policy ship_read
on public.shipping_methods for select
using (is_active or can_manage('orders'));

-- Only super admin and store manager can change shipping.

create policy ship_write
on public.shipping_methods for all
using (
  has_role('super_admin') or has_role('store_manager')
)
with check (
  has_role('super_admin') or has_role('store_manager')
);

create policy coupon_staff
on public.coupons for all
using (can_manage('catalog'))
with check (can_manage('catalog'));


-- 9. ORDERS

create policy orders_read
on public.orders for select
using (user_id = auth.uid() or can_manage('orders'));

create policy orders_staff_update
on public.orders for update
using (can_manage('orders'))
with check (can_manage('orders'));

create policy oi_read
on public.order_items for select
using (
  exists (
    select 1 from public.orders o
    where o.id = order_id
    and (o.user_id = auth.uid() or can_manage('orders'))
  )
);

create policy pay_read
on public.payments for select
using (
  exists (
    select 1 from public.orders o
    where o.id = order_id
    and (o.user_id = auth.uid() or can_manage('orders'))
  )
);

create policy pay_staff_write
on public.payments for update
using (can_manage('orders'))
with check (can_manage('orders'));

create policy shp_read
on public.shipments for select
using (
  exists (
    select 1 from public.orders o
    where o.id = order_id
    and (o.user_id = auth.uid() or can_manage('orders'))
  )
);

create policy shp_write
on public.shipments for all
using (can_manage('orders'))
with check (can_manage('orders'));

create policy redeem_staff
on public.coupon_redemptions for select
using (can_manage('orders'));


-- 10. REVIEWS

create policy rev_read
on public.reviews for select
using (
  is_approved
  or user_id = auth.uid()
  or can_manage('content')
);

create policy rev_insert
on public.reviews for insert
with check (
  user_id = auth.uid()
  and is_approved = false
);

create policy rev_staff
on public.reviews for update
using (can_manage('content'))
with check (can_manage('content'));

create policy rev_delete
on public.reviews for delete
using (
  user_id = auth.uid()
  or can_manage('content')
);


-- 11. NEWSLETTER

create policy news_insert
on public.newsletter_subscribers for insert
with check (true);

create policy news_staff
on public.newsletter_subscribers for select
using (can_manage('content'));

create policy news_staff_upd
on public.newsletter_subscribers for update
using (can_manage('content'))
with check (can_manage('content'));

create policy news_staff_del
on public.newsletter_subscribers for delete
using (can_manage('content'));


-- 12. BANNERS

create policy banner_read
on public.banners for select
using (is_active or can_manage('content'));

create policy banner_write
on public.banners for all
using (can_manage('content'))
with check (can_manage('content'));


-- 13. STORE SETTINGS

create policy set_read
on public.store_settings for select
using (
  is_public
  or has_role('super_admin')
  or has_role('store_manager')
);

create policy set_write
on public.store_settings for all
using (
  has_role('super_admin')
  or has_role('store_manager')
)
with check (
  has_role('super_admin')
  or has_role('store_manager')
);


-- 14. AUDIT LOGS

create policy audit_read
on public.audit_logs for select
using (has_role('super_admin'));


-- 15. GENERAL AUDIT TRIGGER

create or replace function log_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (
    actor_id, action, table_name, record_id, old_data, new_data
  )
  values (
    auth.uid(),
    tg_op,
    tg_table_name,
    coalesce(
      (case when tg_op = 'DELETE' then old.id else new.id end)::text,
      null
    ),
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end
  );

  return coalesce(new, old);
end $$;


do $$
declare t text;
begin
  foreach t in array array[
    'products','categories','coupons','orders',
    'user_roles','shipping_methods','banners'
  ]
  loop
    execute format(
      'create trigger trg_audit_%1$s
       after insert or update or delete on public.%1$s
       for each row execute function public.log_audit()',
      t
    );
  end loop;
end $$;


-- 16. STORE SETTINGS AUDIT

create or replace function log_audit_settings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (
    actor_id, action, table_name, record_id, old_data, new_data
  )
  values (
    auth.uid(),
    tg_op,
    'store_settings',
    coalesce(new.key, old.key),
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end
  );

  return coalesce(new, old);
end $$;

create trigger trg_audit_settings
after insert or update or delete
on public.store_settings
for each row
execute function public.log_audit_settings();


-- 17. PRODUCT IMAGE STORAGE

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "product images public read"
on storage.objects for select
using (bucket_id = 'product-images');

create policy "product images staff write"
on storage.objects for insert
with check (
  bucket_id = 'product-images'
  and can_manage('catalog')
);

create policy "product images staff update"
on storage.objects for update
using (
  bucket_id = 'product-images'
  and can_manage('catalog')
)
with check (
  bucket_id = 'product-images'
  and can_manage('catalog')
);

create policy "product images staff delete"
on storage.objects for delete
using (
  bucket_id = 'product-images'
  and can_manage('catalog')
);

