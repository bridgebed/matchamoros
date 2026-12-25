-- Quita lo temporal de 20261227000000: ya no quedan fotos de visitas en el almacén público.
drop policy "Temporal: admin lee las fotos por mover" on storage.objects;
drop policy "Temporal: admin guarda las fotos movidas" on storage.objects;
drop function public.list_visit_files_to_move();
