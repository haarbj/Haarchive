-- Article series (e.g. "Fueling Fridays"): a minimal entity plus a
-- one-to-at-most-one association between an existing articles row and a
-- series, with an explicit editorial position and a per-installment
-- announcement flag. Deliberately NOT a parallel content system --
-- articles stay exactly what they are today (slug, content, status,
-- published_at all untouched); this just adds "this article is also
-- installment N of series X, and here's whether an unpublished one has
-- been announced yet."
--
-- planned_total communicates the INTENDED length of a series independent
-- of how many article rows/associations currently exist -- Fueling
-- Fridays can be planned_total = 9 with only two real associations. This
-- is why there is no "placeholder" article or association for an
-- unwritten installment: position gaps (3 has no row, 2 and 4 do) are
-- valid and expected, and the series' own planned_total is what
-- communicates the larger scope, not a count of rows.
create table public.article_series (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  planned_total integer check (planned_total is null or planned_total > 0),
  is_completed boolean not null default false,
  cadence_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger on_article_series_updated
  before update on public.article_series
  for each row execute function public.set_updated_at();

-- article_id is unique (not part of a composite key) -- "an article can
-- belong to at most one series" is a hard constraint, not just a UI
-- convention. (series_id, position) is unique so two installments can
-- never claim the same editorial slot; position itself is never required
-- to be consecutive (gaps are valid -- see the module comment above).
--
-- is_announced controls public visibility of an UNPUBLISHED installment
-- only -- a published article's series row is automatically publicly
-- visible regardless of this flag (see the RLS policy below and
-- src/lib/articles/series.ts, which applies the identical rule in app
-- code for the server-side reads that resolve an announced draft's
-- title).
create table public.article_series_memberships (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null unique references public.articles (id) on delete cascade,
  series_id uuid not null references public.article_series (id) on delete cascade,
  position integer not null check (position > 0),
  is_announced boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (series_id, position)
);

create trigger on_article_series_memberships_updated
  before update on public.article_series_memberships
  for each row execute function public.set_updated_at();

create index idx_article_series_memberships_series_id on public.article_series_memberships (series_id);

alter table public.article_series enable row level security;
alter table public.article_series_memberships enable row level security;

-- A series' own metadata (title/description/planned_total/cadence_label)
-- never contains unpublished content and isn't itself a spoiler -- same
-- publicness as a category or section title. Whether a series actually
-- APPEARS on the public dashboard (it needs at least one publicly visible
-- installment) is an application-layer decision, not an RLS one; nothing
-- sensitive leaks by this table being unconditionally readable.
create policy "article_series_select_all" on public.article_series
  for select to public using (true);

-- The real data-layer gate: a membership row -- meaning its article_id,
-- series_id, and position, which is how a reader learns "this article is
-- part N of this series" at all -- is publicly selectable only once
-- that installment is either announced OR the article itself has already
-- published. An unannounced, unpublished draft's membership row is
-- invisible outright, not merely unrendered: a direct, unauthenticated
-- request against this table for that row returns nothing.
--
-- Deliberately does NOT add a matching public-read carve-out on
-- `articles` itself for an announced-but-unpublished row (unlike
-- article_contributors_select_published's pattern for a PUBLISHED
-- article). articles_select_published (status = 'published') stays the
-- only public-read policy on articles -- an announced draft's own title
-- is resolved only through our own service-role-mediated server code
-- (see loadPublicSeriesGroups/loadSeriesNavigatorForArticle in
-- src/lib/articles/series.ts), which deliberately returns a narrow field
-- set (never the full `content`). This is stricter than the brief
-- strictly required (which only asked to protect UNANNOUNCED titles) --
-- but it means even an announced, still-unpublished draft's title and
-- body stay unreachable by a raw, unauthenticated PostgREST request
-- directly against `articles`, not just unrendered by our own UI.
create policy "article_series_memberships_select_visible" on public.article_series_memberships
  for select to public using (
    is_announced = true
    or exists (
      select 1 from public.articles
      where articles.id = article_series_memberships.article_id and articles.status = 'published'
    )
  );
