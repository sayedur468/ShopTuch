-- Run manually in the Supabase SQL Editor after creating your own account.
-- Replace the email below with the exact email address of the trusted store owner.
-- Never expose the Supabase service-role key in frontend code.
insert into public.user_roles (user_id, role)
select id, 'super_admin'::public.app_role
from auth.users
where lower(email) = lower('REPLACE-WITH-OWNER-EMAIL@example.com')
on conflict (user_id, role) do nothing;

-- Verify the assignment. Expected: exactly one row for the owner account.
select u.email, r.role
from public.user_roles r
join auth.users u on u.id = r.user_id
where lower(u.email) = lower('REPLACE-WITH-OWNER-EMAIL@example.com');
