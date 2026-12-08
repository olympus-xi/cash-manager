create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('income','expense')),
  icon text not null default '',
  color text not null default '#6b7280',
  sort_order int not null default 0,
  is_default boolean not null default false,
  is_fallback boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index categories_one_fallback_per_kind on public.categories (user_id, kind) where is_fallback;
create index categories_user_sort_idx on public.categories (user_id, kind, sort_order);
alter table public.categories enable row level security;
create policy "categories_owner_all" on public.categories
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income','expense')),
  amount_satang bigint not null check (amount_satang > 0),
  category_id uuid not null references public.categories(id),
  occurred_on date not null default ((now() at time zone 'Asia/Bangkok')::date),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index transactions_user_month_idx on public.transactions (user_id, occurred_on desc);
alter table public.transactions enable row level security;
create policy "transactions_owner_all" on public.transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create function public.enforce_transaction_category() returns trigger
language plpgsql security definer set search_path = public as $$
declare c public.categories%rowtype;
begin
  select * into c from public.categories where id = new.category_id;
  if not found then raise exception 'category_not_found'; end if;
  if c.user_id <> new.user_id then raise exception 'category_wrong_user'; end if;
  if c.kind <> new.kind then raise exception 'category_kind_mismatch'; end if;
  return new;
end $$;
create trigger transactions_enforce_category
  before insert or update of category_id, kind on public.transactions
  for each row execute function public.enforce_transaction_category();

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger transactions_touch_updated_at
  before update on public.transactions
  for each row execute function public.touch_updated_at();
