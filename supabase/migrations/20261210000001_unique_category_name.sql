alter table public.categories
  add constraint categories_user_kind_name_key unique (user_id, kind, name);
