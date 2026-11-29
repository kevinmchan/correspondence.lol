-- The ladder, in a room. Playing alone, the next board is drawn at a level
-- that moves with how the boards go (postmarks/difficulty.js). A room now has
-- a ladder of its own, by the same rules, and everybody in the room is on it
-- together: every board finished in the room moves it, whoever played it, as
-- if one person had played them all (the owner's choice, 29 November 2026).
--
--   up a level after three boards solved clean (no hint asked for, no heart
--     lost), which need not be in a row;
--   down a level after any board failed (out of hearts);
--   down a level after two boards in a row solved with help;
--   a move to another level begins both counts again; nothing is below level
--     0 or above level 5.
--
-- A board is one finished game Together, or one person's finished run of a
-- time trial. A game carries the level it was drawn at; one that carries none
-- does not move the ladder: a pass phrase (its board is sized to its phrase,
-- and it can be won without solving the board), a board being tried again,
-- and any game from before this. A board counts once.
--
-- The board is still drawn and rated in the browser of whoever starts the
-- game, at the level room_get gives it; the database only keeps the ladder.

create table postmarks.ladders (
  room_id uuid primary key references rooms.rooms on delete cascade,
  level smallint not null default 0 check (level between 0 and 5),
  clean smallint not null default 0,   -- boards solved clean at this level
  helped smallint not null default 0,  -- boards in a row solved with help
  updated_at timestamptz not null default now()
);

alter table postmarks.ladders enable row level security; -- no policies: reached only through the functions below
revoke all on postmarks.ladders from public, anon, authenticated;

alter table postmarks.games
  add column level smallint check (level between 0 and 5), -- the level it was drawn at; null: not on the ladder
  add column helped boolean not null default false,        -- together: somebody asked for a hint
  add column counted boolean not null default false;       -- together: the ladder has moved by it

alter table postmarks.runs
  add column helped boolean not null default false,
  add column counted boolean not null default false;

-- The room's ladder after one more board (mirrors climb in difficulty.js).
create function postmarks.climb(p_room uuid, p_won boolean, p_helped boolean) returns void
language plpgsql set search_path = '' as $$
declare
  l postmarks.ladders;
begin
  insert into postmarks.ladders (room_id) values (p_room) on conflict (room_id) do nothing;
  select * into l from postmarks.ladders where room_id = p_room for update;
  if not p_won then
    l.level := greatest(0, l.level - 1); l.clean := 0; l.helped := 0;
  elsif p_helped then
    if l.helped + 1 >= 2 then
      l.level := greatest(0, l.level - 1); l.clean := 0; l.helped := 0;
    else
      l.helped := l.helped + 1;
    end if;
  elsif l.clean + 1 >= 3 then
    l.level := least(5, l.level + 1); l.clean := 0; l.helped := 0;
  else
    l.clean := l.clean + 1; l.helped := 0;
  end if;
  update postmarks.ladders
    set level = l.level, clean = l.clean, helped = l.helped, updated_at = now()
    where room_id = p_room;
end;
$$;

-- A run of a time trial ended: the ladder moves by it, the first time.
create function postmarks.count_run(g postmarks.games, r postmarks.runs) returns void
language plpgsql set search_path = '' as $$
begin
  if g.level is null or r.practice or r.counted or r.status = 'playing' then
    return;
  end if;
  perform postmarks.climb(g.room_id, r.status = 'won', r.helped or r.hearts < 3);
  update postmarks.runs set counted = true where game_id = r.game_id and seat = r.seat;
end;
$$;

revoke execute on function postmarks.climb(uuid, boolean, boolean) from public, anon, authenticated;
revoke execute on function postmarks.count_run(postmarks.games, postmarks.runs) from public, anon, authenticated;

-- A hint was asked for: that board has had help. (Hints are worked out in the
-- browser, so it has to say.) Nothing is said back, and asking twice is as
-- asking once.
create function public.postmarks_helped(p_game uuid, p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  g postmarks.games;
  v_me smallint;
begin
  select * into g from postmarks.games where id = p_game and deleted_at is null;
  if not found then
    raise exception 'Game not found.' using errcode = 'P0002';
  end if;
  v_me := rooms.seat(g.room_id, p_token);
  if v_me is null then
    raise exception 'Join the room to play.' using errcode = 'P0001';
  end if;
  if g.mode = 'coop' then
    update postmarks.games set helped = true where id = p_game and status = 'playing' and not helped;
  else
    update postmarks.runs set helped = true where game_id = p_game and seat = v_me and status = 'playing' and not helped;
  end if;
end;
$$;

revoke execute on function public.postmarks_helped(uuid, text) from public;
grant execute on function public.postmarks_helped(uuid, text) to anon, authenticated;

-- postmarks_start takes the level the board was drawn at (p_level; left out,
-- the game is not on the ladder, which is what a page from before this
-- sends). Otherwise as it was.
drop function public.postmarks_start(uuid, text, text, integer, integer[], integer[], text);

create function public.postmarks_start(
  p_room uuid, p_token text, p_mode text, p_size integer, p_regions integer[], p_solution integer[],
  p_phrase text default null, p_level integer default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_seat smallint := rooms.seat(p_room, p_token);
  v_name text;
  -- spaces are tidied, and a phone's curly apostrophe is taken as a plain one
  v_phrase text := nullif(regexp_replace(btrim(translate(coalesce(p_phrase, ''), '‘’', '''''')), '\s+', ' ', 'g'), '');
  v_by smallint;
  v_what text;
  v_tokens jsonb;
  v_rows smallint[];
  g postmarks.games;
begin
  if v_seat is null then
    raise exception 'Join the room to start a game.' using errcode = 'P0001';
  end if;
  if p_mode is null or p_mode not in ('coop', 'trial', 'phrase') then
    raise exception 'Unknown kind of game.' using errcode = '22023';
  end if;
  if p_size is null or p_size < 5 or p_size > 9 then
    raise exception 'Grid size must be 5 to 9.' using errcode = '22023';
  end if;
  if p_level is not null and (p_level < 0 or p_level > 5) then
    raise exception 'Unknown level.' using errcode = '22023';
  end if;
  if coalesce(array_length(p_regions, 1), 0) <> p_size * p_size
     or coalesce(array_length(p_solution, 1), 0) <> p_size
     or exists (select 1 from unnest(p_regions) r where r is null or r < 0 or r >= p_size)
     or exists (select 1 from unnest(p_solution) s where s is null or s < 0 or s >= p_size)
     or (select count(distinct s) from unnest(p_solution) s) <> p_size
     or (select count(distinct p_regions[(t.ord - 1) * p_size + t.col + 1])
         from unnest(p_solution) with ordinality as t(col, ord)) <> p_size then
    raise exception 'That is not a valid puzzle.' using errcode = '22023';
  end if;

  if p_mode = 'phrase' then
    if v_phrase is null then
      v_phrase := postmarks.random_phrase();
    else
      if char_length(v_phrase) > 60 or v_phrase !~ ('^[A-Za-z0-9 .,!?''' || postmarks.emoji_class() || '-]+$') then
        raise exception 'A phrase is up to 60 characters: letters, numbers, emoji, spaces and simple punctuation.' using errcode = '22023';
      end if;
      -- a guess is compared on letters and numbers, so there has to be one
      if v_phrase !~ '[A-Za-z0-9]' then
        raise exception 'A phrase needs at least one letter or number, so that it can be guessed.' using errcode = '22023';
      end if;
      -- every post of the board must unlock a token. Words are split to make more,
      -- but only between letters, so a short phrase can run out.
      if jsonb_array_length(postmarks.tokenize(v_phrase, p_size)) <> p_size then
        raise exception 'That phrase is too short: it has to fill % posts.', p_size using errcode = '22023';
      end if;
      v_by := v_seat;
    end if;
    v_tokens := postmarks.tokenize(v_phrase, p_size);
    -- each token goes inside a different letter of the board
    v_rows := array(select r::smallint from generate_series(0, p_size - 1) r order by random());
  else
    v_phrase := null;
  end if;

  insert into postmarks.games (room_id, mode, size, regions, solution, cells, phrase, phrase_by, phrase_tokens, phrase_order, level)
  values (p_room, p_mode, p_size, p_regions::smallint[], p_solution::smallint[],
          array_fill(0::smallint, array[p_size * p_size]), v_phrase, v_by, v_tokens,
          (select array_agg(v_rows[((e.i - 1) % p_size) + 1] order by e.i)
           from jsonb_array_elements(v_tokens) with ordinality as e(tok, i)),
          case when p_mode <> 'phrase' then p_level::smallint end) -- (a pass phrase is not on the ladder)
  returning * into g;

  select m.name into v_name from rooms.members m where m.room_id = p_room and m.seat = v_seat;
  v_what := case p_mode
    when 'trial' then ' started a Postmarks time trial'
    when 'phrase' then case when v_by is null then ' started a Postmarks pass phrase' else ' wrote a Postmarks pass phrase to solve' end
    else ' started a game of Postmarks' end;
  perform rooms.announce(p_room, v_name || v_what, 'postmarks', g.id);
  perform rooms.notify(p_room, v_seat, v_name || v_what, '/postmarks/?game=' || g.id, 'game:' || g.id);
  return postmarks.game_view(g, v_seat);
end;
$$;

revoke execute on function public.postmarks_start(uuid, text, text, integer, integer[], integer[], text, integer) from public;
grant execute on function public.postmarks_start(uuid, text, text, integer, integer[], integer[], text, integer) to anon, authenticated;

-- postmarks_play: as it was, and a board that ends moves the room's ladder.
create or replace function public.postmarks_play(p_game uuid, p_token text, p_type text, p_cells integer[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g postmarks.games;
  r postmarks.runs;
  v_me smallint;
  m record;
begin
  select * into g from postmarks.games where id = p_game for update;
  if not found then
    raise exception 'Game not found.' using errcode = 'P0002';
  end if;
  v_me := rooms.seat(g.room_id, p_token);
  if v_me is null then
    raise exception 'Join the room to play.' using errcode = 'P0001';
  end if;

  if g.mode <> 'coop' then
    select * into r from postmarks.runs where game_id = g.id and seat = v_me for update;
    if not found then
      raise exception 'Start the game first.' using errcode = 'P0001';
    end if;
    if r.status <> 'playing' then
      raise exception 'You have finished this game.' using errcode = 'P0001';
    end if;
    m := postmarks.apply_move(g.size, g.regions, g.solution, r.cells, r.hearts, p_type, p_cells, v_me);
    update postmarks.runs
    set cells = m.cells, hearts = m.hearts, status = m.status, last = m.last, moves = moves + 1,
        finished_at = case when m.status <> 'playing' then now() end
    where game_id = g.id and seat = v_me
    returning * into r;
    if r.status <> 'playing' then
      perform postmarks.announce_run(g, r);
      perform postmarks.count_run(g, r);
    end if;
    return postmarks.game_view(g, v_me);
  end if;

  perform postmarks.check_turn(g, v_me);
  m := postmarks.apply_move(g.size, g.regions, g.solution, g.cells, g.hearts, p_type, p_cells, v_me);
  update postmarks.games
  set cells = m.cells, hearts = m.hearts, status = m.status, last = m.last, moves = moves + 1, updated_at = now()
  where id = p_game
  returning * into g;

  if g.status = 'won' then
    perform rooms.announce(g.room_id,
      'Postmarks solved in ' || g.moves || ' turns with ' || g.hearts || ' of 3 hearts left', 'postmarks', g.id);
  elsif g.status = 'lost' then
    perform rooms.announce(g.room_id, 'A game of Postmarks ran out of hearts', 'postmarks', g.id);
  end if;
  if g.status <> 'playing' and g.level is not null and not g.counted then
    perform postmarks.climb(g.room_id, g.status = 'won', g.helped or g.hearts < 3);
    update postmarks.games set counted = true where id = p_game returning * into g;
  end if;
  return postmarks.game_view(g, v_me);
end;
$$;

-- room_get: as it was, and the level the room's next board is drawn at.
create or replace function rooms.room_view(p_room uuid, p_you smallint, p_after bigint) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id,
    'name', r.name,
    'code', case when p_you is null then null else r.code end,
    'you', p_you,
    'level', case when p_you is null then null else
      coalesce((select l.level from postmarks.ladders l where l.room_id = r.id), 0) end,
    'members', coalesce(
      (select jsonb_agg(m.name order by m.seat) from rooms.members m where m.room_id = r.id), '[]'::jsonb),
    'people', rooms.people(r.id),
    'messages', case when p_you is null then null else coalesce(
      (select jsonb_agg(x.j order by x.id) from (
         select mm.id, jsonb_build_object(
           'id', mm.id, 'seat', mm.seat, 'body', mm.body, 'at', mm.created_at,
           'game_kind', mm.game_kind,
           'game_id', (select g.id from postmarks.games g where g.id = mm.game_id and g.deleted_at is null)) as j
         from rooms.messages mm
         where mm.room_id = r.id and (p_after is null or mm.id > p_after)
         order by mm.id desc limit 200) x), '[]'::jsonb) end,
    'games', case when p_you is null then null else coalesce(
      (select jsonb_agg(x.j order by x.created_at desc) from (
         select g.created_at, jsonb_build_object(
           'id', g.id, 'kind', 'postmarks', 'mode', g.mode, 'size', g.size, 'status', g.status,
           'hearts', g.hearts, 'moves', g.moves,
           'found', (select count(*) from unnest(g.cells) c where c = 2),
           'last_player', (g.last->>'player')::integer, 'phrase_by', g.phrase_by,
           'finished', (select count(*) from postmarks.runs x where x.game_id = g.id and x.status <> 'playing' and not x.practice),
           'mine', (select x.status from postmarks.runs x where x.game_id = g.id and x.seat = p_you and not x.practice),
           'updated_at', g.updated_at) as j
         from postmarks.games g
         where g.room_id = r.id and g.deleted_at is null
         order by g.created_at desc limit 50) x), '[]'::jsonb) end
  )
  from rooms.rooms r where r.id = p_room;
$$;
