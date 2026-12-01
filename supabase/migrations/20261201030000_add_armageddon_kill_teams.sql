insert into public.kill_teams (
  name,
  generic_faction,
  forty_k_faction,
  season,
  box_number,
  box_name,
  category,
  operatives,
  release_date,
  min_operatives,
  max_operatives,
  kill_op,
  trooper_apl
)
values
  ('Legion of The Damned', 'Imperium', 'Space Marines', 6, '23', 'Armageddon', 'Semi-Elite', 8, '2026-12-01', 8, 8, 8, 3),
  ('Nobz', 'Xenos', 'Orks', 6, '23', 'Armageddon', 'Semi-Elite', 8, '2026-12-01', 8, 8, 5, 3)
on conflict (name) do update set
  generic_faction = excluded.generic_faction,
  forty_k_faction = excluded.forty_k_faction,
  season = excluded.season,
  box_number = excluded.box_number,
  box_name = excluded.box_name,
  category = excluded.category,
  operatives = excluded.operatives,
  release_date = excluded.release_date,
  min_operatives = excluded.min_operatives,
  max_operatives = excluded.max_operatives,
  kill_op = excluded.kill_op,
  trooper_apl = excluded.trooper_apl;
