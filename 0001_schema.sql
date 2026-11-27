-- ShopTuch: 0001 core schema
create extension if not exists pgcrypto;

create type app_role as enum ('super_admin','store_manager','product_manager','order_manager');
create type order_status as enum ('pending','confirmed','processing','shipped','delivered','cancelled','refunded');
create type payment_status as enum ('unpaid','pending','paid','failed','refunded','partially_refunded');
create type payment_method as enum ('stripe','cod');
create type discount_type as enum ('percent','fixed');

create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- PROFILES / ROLES
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text, full_name text not null, phone text,
  line1 text not null, line2 text, city text not null, state text,
  postal_code text, country_code char(2) not null,
  is_default_shipping boolean not null default false,
  is_default_billing boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- CATALOG
create table categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categories(id) on delete set null,
  name text not null, slug text not null unique, description text, image_url text,
  sort_order int not null default 0, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete set null,
  name text not null, slug text not null unique, description text,
  regular_price numeric(12,2) not null check (regular_price >= 0),
  sale_price numeric(12,2) check (sale_price is null or (sale_price >= 0 and sale_price <= regular_price)),
  currency char(3) not null default 'USD',
  sku text unique, specs jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  is_active boolean not null default true,
  is_featured boolean not null default false, is_best_seller boolean not null default false,
  is_new boolean not null default false, is_trending boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  url text not null, alt text, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text not null unique, size text, color text,
  price_override numeric(12,2) check (price_override is null or price_override >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (product_id, size, color)
);
create table inventory (
  variant_id uuid primary key references product_variants(id) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  low_stock_threshold int not null default 5,
  updated_at timestamptz not null default now()
);

-- CART / WISHLIST (signed-in users; guest cart lives in browser)
create table carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  variant_id uuid not null references product_variants(id) on delete cascade,
  quantity int not null check (quantity > 0 and quantity <= 99),
  unique (cart_id, variant_id)
);
create table wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references wishlists(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  unique (wishlist_id, product_id)
);

-- SHIPPING / TAX / COUPONS
create table shipping_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null, zone_name text not null default 'Default',
  country_codes text[] not null default '{}',      -- empty = all countries
  fee numeric(12,2) not null default 0 check (fee >= 0),
  free_threshold numeric(12,2) check (free_threshold is null or free_threshold >= 0),
  est_days_min int, est_days_max int,
  is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, type discount_type not null,
  value numeric(12,2) not null check (value > 0),
  min_subtotal numeric(12,2) not null default 0,
  max_uses int, used_count int not null default 0,
  starts_at timestamptz, expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ORDERS
create sequence order_number_seq start 1001;
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('ST-' || nextval('order_number_seq')),
  user_id uuid references auth.users(id) on delete set null,
  guest_email text,
  status order_status not null default 'pending',
  payment_status payment_status not null default 'unpaid',
  payment_method payment_method not null,
  currency char(3) not null,
  subtotal numeric(12,2) not null default 0, discount_total numeric(12,2) not null default 0,
  shipping_total numeric(12,2) not null default 0, tax_total numeric(12,2) not null default 0,
  grand_total numeric(12,2) not null default 0,
  coupon_id uuid references coupons(id) on delete set null,
  shipping_method_id uuid references shipping_methods(id) on delete set null,
  shipping_address jsonb not null, billing_address jsonb not null,
  tracking_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (user_id is not null or guest_email is not null)
);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null, sku text, size text, color text,
  unit_price numeric(12,2) not null, quantity int not null check (quantity > 0),
  line_total numeric(12,2) not null
);
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  provider text not null, provider_reference text,
  amount numeric(12,2) not null, currency char(3) not null,
  status payment_status not null default 'pending',
  refunded_amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  carrier text, tracking_number text, tracking_url text,
  shipped_at timestamptz, delivered_at timestamptz, est_delivery date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references coupons(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  discount_amount numeric(12,2) not null,
  created_at timestamptz not null default now(),
  unique (coupon_id, order_id)
);

-- CONTENT
create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  title text, body text, is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create table newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table banners (
  id uuid primary key default gen_random_uuid(),
  image_url text not null, alt text not null, link_url text,
  sort_order int not null default 0, is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table store_settings (
  key text primary key, value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid, action text not null, table_name text not null,
  record_id text, old_data jsonb, new_data jsonb,
  created_at timestamptz not null default now()
);

-- INDEXES
create index on products (category_id); create index on products (is_active, created_at desc);
create index on product_images (product_id); create index on product_variants (product_id);
create index on orders (user_id); create index on orders (status, created_at desc);
create index on order_items (order_id); create index on reviews (product_id, is_approved);
create index on addresses (user_id); create index on cart_items (cart_id);
create index on audit_logs (table_name, created_at desc);

-- updated_at triggers
do $$ declare t text; begin
  foreach t in array array['profiles','addresses','categories','products','product_variants','inventory','carts','shipping_methods','coupons','orders','payments','shipments','store_settings']
  loop execute format('create trigger trg_%1$s_updated before update on %1$s for each row execute function set_updated_at()', t); end loop;
end $$;

-- auto-create profile on signup
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- default settings
insert into store_settings (key, value, is_public) values
 ('store', '{"name":"ShopTuch","default_currency":"USD"}', true),
 ('tax', '{"enabled":false,"rate_percent":0}', true),
 ('payments', '{"stripe_enabled":true,"cod_enabled":false}', true);
insert into shipping_methods (name, zone_name, fee, free_threshold, est_days_min, est_days_max)
 values ('Standard International','Worldwide',15.00,200.00,7,14);

-- Disable Stripe until payment gateway integration is complete
update public.store_settings
set value = jsonb_set(
  value,
  '{stripe_enabled}',
  'false'::jsonb
)
where key = 'payments';

-- ShopTuch: Default product categories

insert into public.categories
  (name, slug, description, sort_order, is_active)
values
  ('Men''s Fashion', 'mens-fashion', 'Premium fashion and essentials for men.', 1, true),
  ('Women''s Fashion', 'womens-fashion', 'Premium fashion and essentials for women.', 2, true),
  ('Baby Fashion', 'baby-fashion', 'Clothing and essentials for babies.', 3, true),
  ('Bags', 'bags', 'Premium bags and everyday carry.', 4, true),
  ('Shoes', 'shoes', 'Footwear for every occasion.', 5, true),
  ('Accessories', 'accessories', 'Finishing touches and fashion accessories.', 6, true)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;
