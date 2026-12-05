update public.kill_teams
set name = 'Nobz Mob'
where name = 'Nobz';

do $$
declare
  missing_mappings text[];
begin
  with mappings (team_name, archetype_name) as (
    values
      ('Legion of The Damned', 'Seek And Destroy'),
      ('Legion of The Damned', 'Security'),
      ('Nobz Mob', 'Seek And Destroy'),
      ('Nobz Mob', 'Security')
  )
  select array_agg(format('%s / %s', mappings.team_name, mappings.archetype_name))
  into missing_mappings
  from mappings
  left join public.kill_teams on kill_teams.name = mappings.team_name
  left join public.tac_op_archetypes on tac_op_archetypes.name = mappings.archetype_name
  where kill_teams.id is null or tac_op_archetypes.id is null;

  if missing_mappings is not null then
    raise exception 'Could not resolve kill team tactical-operation archetype mappings: %', array_to_string(missing_mappings, ', ');
  end if;

  insert into public.kill_team_tac_op_archetypes (team_id, tac_op_archetype_id)
  select kill_teams.id, tac_op_archetypes.id
  from (values
    ('Legion of The Damned', 'Seek And Destroy'),
    ('Legion of The Damned', 'Security'),
    ('Nobz Mob', 'Seek And Destroy'),
    ('Nobz Mob', 'Security')
  ) as mappings(team_name, archetype_name)
  join public.kill_teams on kill_teams.name = mappings.team_name
  join public.tac_op_archetypes on tac_op_archetypes.name = mappings.archetype_name
  on conflict do nothing;
end;
$$;
