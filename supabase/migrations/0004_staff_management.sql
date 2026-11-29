
-- ShopTuch: Secure Staff Role Management
-- Only the existing Super Admin can manage staff roles.

-- 1. Protect the super_admin role from application changes.
create or replace function public.protect_super_admin_role()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if TG_OP = 'DELETE' then
    if OLD.role = 'super_admin' then
      raise exception 'The Super Admin role is protected.';
    end if;
    return OLD;
  end if;

  if NEW.role = 'super_admin' then
    raise exception 'Creating or assigning another Super Admin is not allowed.';
  end if;

  if TG_OP = 'UPDATE' and OLD.role = 'super_admin' then
    raise exception 'The Super Admin role is protected.';
  end if;

  return NEW;
end;
$$;

drop trigger if exists protect_super_admin_role
on public.user_roles;

create trigger protect_super_admin_role
before insert or update or delete
on public.user_roles
for each row
execute function public.protect_super_admin_role();


-- 2. Secure function to grant or revoke staff roles.
create or replace function public.manage_staff_role(
  p_email text,
  p_role public.app_role,
  p_action text
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_user_id uuid;
  normalized_email text;
begin
  if auth.uid() is null
     or not public.has_role('super_admin'::public.app_role) then
    raise exception 'Super Admin access required.';
  end if;

  normalized_email := lower(trim(p_email));

  if normalized_email is null or normalized_email = '' then
    raise exception 'A valid staff email is required.';
  end if;

  if p_role = 'super_admin'::public.app_role then
    raise exception 'Super Admin cannot be assigned through staff management.';
  end if;

  if p_role not in (
    'store_manager',
    'product_manager',
    'order_manager'
  ) then
    raise exception 'Invalid staff role.';
  end if;

  if p_action not in ('grant', 'revoke') then
    raise exception 'Action must be grant or revoke.';
  end if;

  select id
  into target_user_id
  from auth.users
  where lower(email) = normalized_email
  limit 1;

  if target_user_id is null then
    raise exception 'No registered account found for this email.';
  end if;

  if target_user_id = auth.uid() then
    raise exception 'You cannot change your own staff roles.';
  end if;

  if p_action = 'grant' then
    insert into public.user_roles (user_id, role)
    values (target_user_id, p_role)
    on conflict (user_id, role) do nothing;

    return 'Staff role granted successfully.';
  end if;

  delete from public.user_roles
  where user_id = target_user_id
    and role = p_role;

  return 'Staff role revoked successfully.';
end;
$$;


-- 3. Restrict function execution.
revoke all on function public.manage_staff_role(text, public.app_role, text)
from public, anon;

grant execute on function public.manage_staff_role(text, public.app_role, text)
to authenticated;
