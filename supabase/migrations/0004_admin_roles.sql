-- Admin authorization is assigned only by a trusted operator through Supabase.
alter table profiles add column if not exists role text not null default 'customer';
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('customer', 'admin'));

-- Keep a customer's self-service profile update from changing the authorization role.
revoke update on profiles from authenticated;
grant update (name, phone) on profiles to authenticated;

-- Saved address metadata and one optional default address per user.
alter table addresses add column if not exists address_type text not null default 'home';
alter table addresses add column if not exists building text not null default '';
alter table addresses add column if not exists landmark text not null default '';
alter table addresses add column if not exists is_default boolean not null default false;
alter table addresses drop constraint if exists addresses_address_type_check;
alter table addresses add constraint addresses_address_type_check check (address_type in ('home', 'office', 'apartment', 'other'));
create unique index if not exists addresses_one_default_per_user on addresses(user_id) where is_default;
