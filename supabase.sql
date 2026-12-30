-- Onde o site guarda os menus (lib/store.js). Correr uma vez no SQL Editor do Supabase.
create table if not exists public.rio_menus (
  chave text primary key,
  valor text not null
);
-- Sem regras de acesso: só o servidor do site, com a chave secreta, lê e grava.
alter table public.rio_menus enable row level security;
revoke all on public.rio_menus from anon, authenticated;
grant select, insert, update, delete on public.rio_menus to service_role;
