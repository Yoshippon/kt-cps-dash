update public.maps
set name = 'Hivesprawl'
where name in ('Armageddon', 'Battlefields Armageddon');

update public.maps
set name = 'Armageddon'
where name in ('KZ Armageddon', 'Killzone Armageddon');

update public.kill_teams
set name = 'Nobz Mob'
where name = 'Nobz';
