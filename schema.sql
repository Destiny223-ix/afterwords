-- AFTERWORDS production reference schema. Apply in Supabase SQL Editor.
-- This is an RLS-first migration scaffold; the bundled MVP uses SQLite until an adapter is connected.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique not null, name text not null, bio text default '', avatar text default '', cover text default '',
 area text default '', interests text[] default '{}', opt_in boolean default false, distance integer default 25,
 availability text default 'Flexible', settings jsonb default '{}', role text default 'member', created_at timestamptz default now()
);
create table if not exists public.posts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 title text not null, body text not null, category text default 'Memories', visibility text default 'private' check (visibility in ('private','invited','members','public')),
 format text default 'story', image text default '', video text default '', audio text default '', hashtags text default '',
 collection_id uuid, publication_id uuid, status text default 'draft', scheduled_at timestamptz, anonymous boolean default false,
 consent boolean default false, created_at timestamptz default now()
);
create table if not exists public.access_grants (item_type text not null,item_id uuid not null,user_id uuid not null references public.profiles(id) on delete cascade,primary key(item_type,item_id,user_id));
create table if not exists public.collections (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,name text not null,description text default '',visibility text default 'private',cover text default '',created_at timestamptz default now());
create table if not exists public.letters (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,title text not null,body text not null,recipient text default '',category text default 'Unsent Letter',visibility text default 'private',delivery_at timestamptz,status text default 'draft',image text default '',created_at timestamptz default now());
create table if not exists public.chapters (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,title text not null,partner text default '',relationship text default 'Friendship',visibility text default 'private',status text default 'draft',approved boolean default false,partner_approved boolean default false,created_at timestamptz default now());
create table if not exists public.invitations (id uuid primary key default gen_random_uuid(),token text unique not null,chapter_id uuid references public.chapters(id) on delete cascade,sender_id uuid references public.profiles(id) on delete cascade,email text default '',recipient_id uuid references public.profiles(id),expires timestamptz,status text default 'pending',created_at timestamptz default now());
create table if not exists public.contributions (id uuid primary key default gen_random_uuid(),chapter_id uuid references public.chapters(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,prompt text,body text,revealed boolean default false,created_at timestamptz default now());
create table if not exists public.hangouts (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,title text not null,description text default '',category text default 'Meet new friends',date date not null,time text default '16:00',area text not null,venue text default '',capacity integer default 8 check(capacity between 2 and 100),budget text default 'Free',image text default '',visibility text default 'public',status text default 'upcoming',age_min integer default 18 check(age_min>=18),instructions text default '',created_at timestamptz default now());
create table if not exists public.join_requests (id uuid primary key default gen_random_uuid(),hangout_id uuid references public.hangouts(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,status text default 'pending',created_at timestamptz default now(),unique(hangout_id,user_id));
create table if not exists public.messages (id uuid primary key default gen_random_uuid(),hangout_id uuid references public.hangouts(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,body text not null,created_at timestamptz default now());
create table if not exists public.comments (id uuid primary key default gen_random_uuid(),post_id uuid references public.posts(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,body text not null,parent_id uuid,created_at timestamptz default now());
create table if not exists public.reactions (post_id uuid references public.posts(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,primary key(post_id,user_id));
create table if not exists public.bookmarks (post_id uuid references public.posts(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,primary key(post_id,user_id));
create table if not exists public.follows (follower uuid references public.profiles(id) on delete cascade,following uuid references public.profiles(id) on delete cascade,primary key(follower,following));
create table if not exists public.notifications (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,type text,title text not null,body text default '',read boolean default false,created_at timestamptz default now());
create table if not exists public.reports (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,target_type text,target_id uuid,reason text,status text default 'pending',created_at timestamptz default now());
create table if not exists public.blocks (blocker uuid references public.profiles(id) on delete cascade,blocked uuid references public.profiles(id) on delete cascade,primary key(blocker,blocked));
create table if not exists public.capsules (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,title text not null,body text,open_at timestamptz not null,visibility text default 'private',created_at timestamptz default now());
create table if not exists public.publications (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,name text not null,description text default '',cover text default '',created_at timestamptz default now());
create table if not exists public.subscriptions (publication_id uuid references public.publications(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,primary key(publication_id,user_id));
create table if not exists public.media (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,filename text,mime text,size bigint,visibility text default 'private',created_at timestamptz default now());
create table if not exists public.verification_records (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,status text default 'pending',provider text,created_at timestamptz default now());
create table if not exists public.trusted_contacts (id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id) on delete cascade,name text,email text,consent boolean default false,created_at timestamptz default now());
-- Restricted helper functions execute with the schema owner's privileges, never with a browser role.
create or replace function public.can_read_post(pid uuid) returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from posts p where p.id=pid and (p.user_id=auth.uid() or (p.status='published' and (p.scheduled_at is null or p.scheduled_at<=now()) and (p.visibility='public' or (p.visibility='members' and auth.uid() is not null) or (p.visibility='invited' and exists(select 1 from access_grants g where g.item_type='post' and g.item_id=p.id and g.user_id=auth.uid())))))); $$;
create or replace function public.can_chat(hid uuid) returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from hangouts h where h.id=hid and (h.user_id=auth.uid() or exists(select 1 from join_requests j where j.hangout_id=h.id and j.user_id=auth.uid() and j.status='approved'))); $$;
create or replace function public.is_admin() returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid() and role='admin'); $$;
-- Enable RLS on every user-data table.
do $$ declare t text; begin foreach t in array array['profiles','posts','access_grants','collections','letters','chapters','invitations','contributions','hangouts','join_requests','messages','comments','reactions','bookmarks','follows','notifications','reports','blocks','capsules','publications','subscriptions','media','verification_records','trusted_contacts'] loop execute format('alter table public.%I enable row level security',t); end loop; end $$;
create policy profiles_read on profiles for select using (id=auth.uid() or coalesce(settings->>'profileVisibility','public')='public');
create policy profiles_write on profiles for update using (id=auth.uid()) with check (id=auth.uid() and role='member');
create policy posts_read on posts for select using (can_read_post(id));
create policy posts_write on posts for insert with check (user_id=auth.uid());
create policy posts_update on posts for update using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy posts_delete on posts for delete using (user_id=auth.uid());
create policy collections_read on collections for select using (user_id=auth.uid() or visibility='public');
create policy collections_write on collections for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy letters_read on letters for select using (user_id=auth.uid() or (visibility='public' and status='published') or (recipient=auth.jwt()->>'email' and status='scheduled' and delivery_at<=now()));
create policy letters_write on letters for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy chapters_read on chapters for select using (user_id=auth.uid() or (visibility='public' and status='published') or exists(select 1 from invitations i where i.chapter_id=chapters.id and i.recipient_id=auth.uid() and i.status='accepted'));
create policy chapters_write on chapters for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy contributions_read on contributions for select using (user_id=auth.uid() or (revealed and exists(select 1 from invitations i where i.chapter_id=contributions.chapter_id and i.recipient_id=auth.uid() and i.status='accepted')));
create policy contributions_write on contributions for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy invitations_read on invitations for select using (sender_id=auth.uid() or recipient_id=auth.uid() or email=auth.jwt()->>'email');
create policy invitations_write on invitations for insert with check (sender_id=auth.uid());
create policy invitations_update on invitations for update using (sender_id=auth.uid() or recipient_id=auth.uid() or email=auth.jwt()->>'email');
create policy hangouts_read on hangouts for select using (visibility='public' or user_id=auth.uid() or exists(select 1 from access_grants g where g.item_type='hangout' and g.item_id=hangouts.id and g.user_id=auth.uid()));
create policy hangouts_write on hangouts for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy requests_read on join_requests for select using (user_id=auth.uid() or exists(select 1 from hangouts h where h.id=hangout_id and h.user_id=auth.uid()));
create policy requests_write on join_requests for insert with check (user_id=auth.uid());
create policy requests_update on join_requests for update using (exists(select 1 from hangouts h where h.id=hangout_id and h.user_id=auth.uid()));
create policy messages_read on messages for select using (can_chat(hangout_id));
create policy messages_write on messages for insert with check (user_id=auth.uid() and can_chat(hangout_id));
create policy comments_read on comments for select using (can_read_post(post_id));
create policy comments_write on comments for insert with check (user_id=auth.uid() and can_read_post(post_id));
create policy reactions_read on reactions for select using (can_read_post(post_id));
create policy reactions_write on reactions for all using (user_id=auth.uid()) with check (user_id=auth.uid() and can_read_post(post_id));
create policy bookmarks_own on bookmarks for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy follows_read on follows for select using (true);
create policy follows_write on follows for all using (follower=auth.uid()) with check (follower=auth.uid());
create policy notifications_own on notifications for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy reports_own on reports for select using (user_id=auth.uid() or is_admin());
create policy reports_write on reports for insert with check (user_id=auth.uid());
create policy blocks_own on blocks for all using (blocker=auth.uid()) with check (blocker=auth.uid());
create policy capsules_own on capsules for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy publications_read on publications for select using (true);
create policy publications_write on publications for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy subscriptions_own on subscriptions for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy media_read on media for select using (user_id=auth.uid() or visibility='public' or (visibility='members' and auth.uid() is not null) or (visibility='invited' and exists(select 1 from access_grants g where g.item_type='media' and g.item_id=media.id and g.user_id=auth.uid())));
create policy media_write on media for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy grants_read on access_grants for select using (user_id=auth.uid());
create policy verification_own on verification_records for select using (user_id=auth.uid() or is_admin());
create policy trusted_own on trusted_contacts for all using (user_id=auth.uid()) with check (user_id=auth.uid());
-- Never expose a hangout's exact venue to unapproved users. Use this view in the application.
revoke select(venue) on public.hangouts from anon,authenticated;
create or replace view public.hangout_discovery with (security_invoker=false) as select h.id,h.user_id,h.title,h.description,h.category,h.date,h.time,h.area,h.capacity,h.budget,h.image,h.visibility,h.status,h.age_min,case when can_chat(h.id) then h.venue else null end as venue from hangouts h where h.visibility='public' or h.user_id=auth.uid() or exists(select 1 from access_grants g where g.item_type='hangout' and g.item_id=h.id and g.user_id=auth.uid());
grant select on public.hangout_discovery to anon,authenticated;
create or replace view public.public_stories as select p.id,case when p.anonymous and (auth.uid() is null or p.user_id<>auth.uid()) then null else p.user_id end as user_id,p.title,p.body,p.category,p.visibility,p.format,p.image,p.video,p.audio,p.hashtags,p.created_at,p.anonymous from posts p where can_read_post(p.id);
grant select on public.public_stories to anon,authenticated;
-- Private Storage bucket. Object paths must begin with the authenticated user's UUID.
insert into storage.buckets(id,name,public) values ('afterwords-media','afterwords-media',false) on conflict do nothing;
create policy media_objects_read on storage.objects for select using (bucket_id='afterwords-media' and (auth.uid()::text=(storage.foldername(name))[1] or exists(select 1 from media m where m.filename=name and (m.visibility='public' or m.user_id=auth.uid() or (m.visibility='members' and auth.uid() is not null) or (m.visibility='invited' and exists(select 1 from access_grants g where g.item_type='media' and g.item_id=m.id and g.user_id=auth.uid())))));
create policy media_objects_write on storage.objects for insert with check (bucket_id='afterwords-media' and auth.uid()::text=(storage.foldername(name))[1]);
create policy media_objects_delete on storage.objects for delete using (bucket_id='afterwords-media' and auth.uid()::text=(storage.foldername(name))[1]);
-- A scheduled Edge Function/cron should notify due letters and capsules without exposing private bodies.
