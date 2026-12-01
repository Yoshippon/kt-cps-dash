update public.maps
set name = 'Battlefields Armageddon'
where name = 'Armaggedon';

insert into public.maps (name, category)
values ('Battlefields Armageddon', 'Open'), ('Killzone Armageddon', 'Open')
on conflict (name) do nothing;

insert into public.player_map_ownership (player_id, map_id)
select players.id, maps.id
from public.players
cross join public.maps
where players.name = 'Joao'
  and maps.name in ('Battlefields Armageddon', 'Killzone Armageddon')
on conflict (player_id, map_id) do nothing;
