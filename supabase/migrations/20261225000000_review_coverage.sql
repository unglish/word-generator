-- Opening a batch no longer recounts the whole study. It reads a saved count of the rows
-- before one moment and counts only the rows since then. The saved count is a cache: it is
-- recounted after 200 batches or an hour, and deleting it is always safe.

-- Take every lock before any work, in the order submissions use, and give up before the
-- one-second deadlock check could cancel somebody else's transaction.
do $$ begin
  perform set_config('lock_timeout', '500ms', true);
  lock table public.review_studies, public.review_responses, public.review_sessions in share row exclusive mode;
end; $$;

create index review_sessions_created on public.review_sessions(study_id, created_at);
create index review_responses_received on public.review_responses(received_at);

create table private.review_coverage (
  study_id text primary key references public.review_studies(id) on delete cascade,
  counted_until timestamptz not null,
  sample_ids text[] not null,
  ratings bigint[] not null,
  exposures bigint[] not null
);
alter table private.review_coverage enable row level security;
revoke all on private.review_coverage from public, anon, authenticated;

-- Ratings and assignments per word from `since` up to, but not including, `until`.
-- No `set` clause, so that the planner can inline this and use the time indexes. Answers are
-- added up before they are matched to the study: a restored database has no statistics yet,
-- and a join could then take minutes.
create function private.count_review_coverage(study_id text, since timestamptz, until timestamptz)
returns table (sample_id text, ratings bigint, exposures bigint) language sql stable as $$
  select a.sample_id, sum(a.rating), sum(a.exposure) from (
    select r.sample_id, 1 as rating, 0 as exposure from public.review_responses r
    where r.status = 'rated' and r.received_at >= since and r.received_at < until
    union all
    select unnest(se.assignments), 0, 1 from public.review_sessions se
    where se.study_id = count_review_coverage.study_id and se.created_at >= since and se.created_at < until
  ) a group by a.sample_id
  having a.sample_id in (select s.id from public.review_samples s where s.study_id = count_review_coverage.study_id);
$$;
revoke all on function private.count_review_coverage(text, timestamptz, timestamptz) from public, anon, authenticated;

-- The rule is unchanged: fewest ratings, then fewest assignments, then random, without a
-- spelling already assigned in the chain. Callers must hold the study row lock.
create or replace function private.choose_review_samples(study_id text, chain_id uuid, batch_length integer)
returns text[] language plpgsql set search_path = '' set plan_cache_mode = 'force_custom_plan' as $$
#variable_conflict use_column
declare
  counted timestamptz;
  -- Rows carry the time their transaction began, so one still being written may be older than now.
  settled timestamptz := now() - interval '1 minute';
begin
  select c.counted_until into counted from private.review_coverage c where c.study_id = choose_review_samples.study_id;
  -- A saved moment in the future means that the server clock was set back.
  if counted is null or counted > now() or counted < now() - interval '1 hour' or 200 <= (
    select count(*) from public.review_sessions se
    where se.study_id = choose_review_samples.study_id and se.created_at >= counted and se.created_at < settled
  ) then
    insert into private.review_coverage as c
      select choose_review_samples.study_id, settled, coalesce(array_agg(n.sample_id), '{}'),
        coalesce(array_agg(n.ratings), '{}'), coalesce(array_agg(n.exposures), '{}')
      from private.count_review_coverage(choose_review_samples.study_id, '-infinity', settled) n
    on conflict (study_id) do update set counted_until = excluded.counted_until,
      sample_ids = excluded.sample_ids, ratings = excluded.ratings, exposures = excluded.exposures;
    counted := settled;
  end if;
  return (
    -- The subquery hides the study from the planner, so that it expects a study of average size.
    -- Right after an import it knows no words of the new study, and would plan for one word.
    with representatives as (
      select distinct on (s.spelling) s.id, s.spelling
      from public.review_samples s where s.study_id = (select choose_review_samples.study_id)
      order by s.spelling, s.draw_index
    ), coverage as (
      select n.sample_id, sum(n.ratings) as ratings, sum(n.exposures) as exposures from (
        select a.* from private.review_coverage c
        cross join lateral unnest(c.sample_ids, c.ratings, c.exposures) a(sample_id, ratings, exposures)
        where c.study_id = choose_review_samples.study_id
        union all
        select * from private.count_review_coverage(choose_review_samples.study_id, counted, 'infinity')
      ) n group by n.sample_id
    ), selected as (
      select r.id from representatives r
      left join coverage c on c.sample_id = r.id
      where not exists (
        select 1 from public.review_sessions se
        cross join lateral unnest(se.assignments) a(sample_id)
        join public.review_samples seen on seen.id = a.sample_id
        where se.study_id = choose_review_samples.study_id and se.chain_id = choose_review_samples.chain_id
          and seen.spelling = r.spelling
      )
      order by coalesce(c.ratings, 0), coalesce(c.exposures, 0), random() limit batch_length
    ) select array_agg(s.id order by random()) from selected s
  );
end;
$$;
