-- Estilo de la ficha pública de cada cafetería: logotipo, color, sello,
-- frase y destacados.
-- Va en su propia tabla para poder dar permiso de editar el estilo sin abrir los demás datos.

create table public.cafe_styles (
  cafe_id uuid primary key references public.cafes (id) on delete cascade,
  -- {"color":"cielo","seal":"leaf","tagline":"...","highlights":["wifi"]}.
  -- La app valida cada opción y usa la normal si falta: una opción nueva no necesita migración.
  style jsonb not null default '{}'::jsonb check (jsonb_typeof(style) = 'object' and pg_column_size(style) <= 4000),
  -- Logotipo en el bucket cafe-photos, siempre dentro de la carpeta de su cafetería.
  logo_path text check (logo_path ~ ('^cafe/' || cafe_id::text || '/[a-zA-Z0-9._-]+$')),
  updated_at timestamptz not null default now()
);

create trigger cafe_styles_set_updated_at
  before update on public.cafe_styles
  for each row execute function public.set_updated_at();

alter table public.cafe_styles enable row level security;

create policy "Público lee el estilo de cafeterías visibles" on public.cafe_styles
  for select to anon, authenticated using (public.cafe_is_visible(cafe_id));
create policy "Admin administra estilos" on public.cafe_styles
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Encargados de cafeterías: su función llega en otra migración; si ya está, pueden editar su estilo.
do $$
begin
  if to_regprocedure('public.manages_cafe(uuid)') is not null then
    create policy "Encargados administran el estilo de su cafetería" on public.cafe_styles
      for all to authenticated
      using (public.manages_cafe(cafe_id)) with check (public.manages_cafe(cafe_id));
  end if;
end $$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
grant select on public.cafe_styles to anon;
grant select, insert, update, delete on public.cafe_styles to authenticated;
grant all on public.cafe_styles to service_role;

-- Para que la API vea la tabla nueva de inmediato.
notify pgrst, 'reload schema';
