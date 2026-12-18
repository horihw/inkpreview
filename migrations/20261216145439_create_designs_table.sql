-- create designs table
-- Saved InkPreview designs. Settings only (placement, size, aging) — never photos.
create table public.designs (
  id          bigint generated always as identity primary key,
  owner_id    text not null default auth.uid(),
  name        text not null,
  settings    jsonb not null default '{}'::jsonb,
  is_public   boolean not null default false,
  share_token text not null default encode(gen_random_bytes(12), 'hex'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (share_token)
);

create index designs_owner_idx on public.designs (owner_id);

alter table public.designs enable row level security;

-- Owners manage their own designs.
create policy "designs_select_own" on public.designs for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "designs_insert_own" on public.designs for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "designs_update_own" on public.designs for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "designs_delete_own" on public.designs for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- Anyone with the share link can read a design the owner marked public.
create policy "designs_select_public" on public.designs for select
  to anon, authenticated using (is_public);

grant select, insert, update, delete on public.designs to authenticated;
grant select on public.designs to anon;
