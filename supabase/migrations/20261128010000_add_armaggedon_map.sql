insert into public.maps (name, category)
values ('Armaggedon', 'Open')
on conflict (name) do nothing;

insert into public.player_map_ownership (player_id, map_id)
select players.id, maps.id
from public.players
cross join public.maps
where players.name = 'Joao'
  and maps.name = 'Armaggedon'
on conflict (player_id, map_id) do nothing;
