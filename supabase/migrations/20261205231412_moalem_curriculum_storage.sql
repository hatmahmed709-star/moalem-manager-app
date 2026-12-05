insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('moalem-curriculum', 'moalem-curriculum', false, 104857600, array['application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

grant usage on schema storage to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;

drop policy if exists "Moalem curriculum read own files" on storage.objects;
create policy "Moalem curriculum read own files"
on storage.objects for select to authenticated
using (bucket_id = 'moalem-curriculum' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Moalem curriculum upload own files" on storage.objects;
create policy "Moalem curriculum upload own files"
on storage.objects for insert to authenticated
with check (bucket_id = 'moalem-curriculum' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Moalem curriculum update own files" on storage.objects;
create policy "Moalem curriculum update own files"
on storage.objects for update to authenticated
using (bucket_id = 'moalem-curriculum' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'moalem-curriculum' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Moalem curriculum delete own files" on storage.objects;
create policy "Moalem curriculum delete own files"
on storage.objects for delete to authenticated
using (bucket_id = 'moalem-curriculum' and (storage.foldername(name))[1] = (select auth.uid())::text);
