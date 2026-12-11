-- Tip Talk schema: profiles, categories, tips, guide steps, likes, bookmarks.
-- Append-only migration. Applied with `supabase db push --remote=<database url>`.

-- Keep updated_at honest on every edited row.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id text primary key,
  name text not null unique,
  position integer not null unique
);

create table public.tips (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  category_id text not null references public.categories (id),
  kind text not null check (kind in ('tip', 'guide')),
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guide_steps (
  id uuid primary key default gen_random_uuid(),
  tip_id uuid not null references public.tips (id) on delete cascade,
  position integer not null check (position > 0),
  body text not null,
  constraint guide_steps_tip_position_key unique (tip_id, position)
);

create table public.tip_likes (
  tip_id uuid not null references public.tips (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tip_id, member_id)
);

create table public.bookmarks (
  tip_id uuid not null references public.tips (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tip_id, member_id)
);

-- Read paths documented in specs/01-data-model.md.
create index tips_category_created_idx on public.tips (category_id, created_at desc);
create index tips_author_idx on public.tips (author_id);
-- guide_steps (tip_id, position) is served by guide_steps_tip_position_key.
create index tip_likes_member_idx on public.tip_likes (member_id);
create index bookmarks_member_created_idx on public.bookmarks (member_id, created_at desc);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger tips_set_updated_at
  before update on public.tips
  for each row execute function public.set_updated_at();

-- One profile per auth user. Security definer so GoTrue's insert can write the
-- profile without a client-facing insert policy.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Member'
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Fixed reference data: eight categories, ordered. Reference data, so it
-- ships with the schema rather than the demo seed.
insert into public.categories (id, name, position)
values
  ('technology', 'Technology', 1),
  ('productivity', 'Productivity', 2),
  ('cooking', 'Cooking', 3),
  ('home-diy', 'Home & DIY', 4),
  ('education', 'Education', 5),
  ('money', 'Money', 6),
  ('health-fitness', 'Health & Fitness', 7),
  ('everyday-life', 'Everyday Life', 8)
on conflict (id) do nothing;
