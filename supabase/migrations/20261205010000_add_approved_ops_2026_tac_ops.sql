insert into public.approved_ops_packs (year, name)
values (2026, 'Approved Ops 2026')
on conflict (year) do update
set name = excluded.name;

insert into public.tac_op_archetypes (name)
values
  ('Recon'),
  ('Seek And Destroy'),
  ('Security'),
  ('Infiltration')
on conflict (name) do nothing;

with pack as (
  select id
  from public.approved_ops_packs
  where year = 2026
),
archetypes as (
  select id, name
  from public.tac_op_archetypes
  where name in ('Recon', 'Seek And Destroy', 'Security', 'Infiltration')
),
ops (number, archetype_name, name, description) as (
  values
    (1, 'Recon', 'Scan Enemy Position', $op$Reveal
The first time a friendly operative performs the Scan Enemies action.

Mission Action
Scan Enemies
1 APL

Place one of your Scanner mission markers within the active operative’s control range. That marker gains a number of Scan points equal to the total unmodified APL stat of enemy operatives within 4" of it.

An operative cannot perform this action during the first turning point, while within control range of an enemy operative, while within 6" of another of your Scanner mission markers, or if friendly operatives have already performed this action twice during this turning point.

Victory Points
At the end of each turning point after the first, you can remove any of your Scanner mission markers friendly operatives control. If the total number of Scan points on those mission markers was 6 or more, you score 1VP. If the total was 8 or more, you score 2VP instead.$op$),
    (2, 'Recon', 'Flare Signal', $op$Reveal
When you first use this STRATEGIC GAMBIT.

Additional Rules
As a STRATEGIC GAMBIT in each turning point after the first, place two of your Flare Site mission markers:

Wholly within your opponent’s territory
More than 2" from the centreline and neutral killzone edges
More than 3" from your other Flare Site markers

Mission Action
Flare
1 APL

One of your Flare Site mission markers the active operative contests is fired.

An operative cannot perform this action while within control range of an enemy operative, or if that marker has already been fired during the battle.

Victory Points
Whenever one of your Flare Site mission markers is fired, you score 1VP.

You cannot score more than 2VP from this op per turning point.$op$),
    (3, 'Recon', 'Scout Ahead', $op$Reveal
When you first use this STRATEGIC GAMBIT.

Additional Rules
As a STRATEGIC GAMBIT in each turning point after the first, select three friendly operatives. You cannot select operatives that are ignored for the kill op. Your opponent then selects two of those operatives to be your scouts for the turning point (if there are only one or two friendly operatives that aren’t incapacitated, they automatically become your scouts).

Victory Points
At the end of each turning point after the first, if both of your scouts are wholly within your opponent’s territory, not within control range of enemy operatives, and not within 6" of each other, you score 1VP.

At the end of each turning point after the first, for each of your scouts within 4" of your opponent’s drop zone, not within control range of enemy operatives, and not within 6" of each other, you score 1VP.

You cannot score more than 2VP from this op per turning point.$op$),
    (4, 'Seek And Destroy', 'Trophies', $op$Reveal
The first time you place a Trophy marker.

Additional Rules
Up to six times per battle, whenever any enemy operative that isn’t ignored for the kill op is incapacitated, you can use this rule. If you do, before it’s removed from the killzone, place one of your Trophy mission markers within its control range.

Mission Action
Claim Trophy
1 APL

Remove one of your Trophy markers the active operative controls.

An operative cannot perform this action during the first turning point or while within control range of an enemy operative.

Victory Points
Whenever a friendly operative performs the Claim Trophy action, you score 1VP.

You cannot score more than 2VP from this op per turning point.$op$),
    (5, 'Seek And Destroy', 'Blood Rites', $op$Reveal
When you first use this STRATEGIC GAMBIT.

Additional Rules
As a STRATEGIC GAMBIT in the second turning point, place your three Ceremony mission markers in the killzone. They cannot be placed within 4" of each other.

Whenever an enemy operative that isn’t ignored for the kill op is incapacitated, select one of your Ceremony mission markers within 3" of it that isn’t blooded to become blooded.

Mission Action
Blood Ritual
1 APL

One of your blooded Ceremony mission markers the active operative contests also becomes anointed.

An operative cannot perform this action within control range of an enemy operative.

Victory Points
At the end of the battle, for each of your Ritual mission markers that is blooded, you score 1VP. For each of those markers which is also anointed, you score an additional 1VP.$op$),
    (6, 'Seek And Destroy', 'Targeted For Elimination', $op$Reveal
When you first use this STRATEGIC GAMBIT.

Additional Rules
As a STRATEGIC GAMBIT in each turning point after the first, select three enemy operatives. You cannot select operatives that are ignored for the kill op. Your opponent then selects two of those operatives to be your targets for the turning point (if there are only one or two enemy operatives that aren’t incapacitated, they automatically become your targets).

Victory Points
Whenever a friendly operative incapacitates one of your targets for this turning point, you score 1VP.$op$),
    (7, 'Security', 'Seekers', $op$Reveal
When you first use this STRATEGIC GAMBIT.

Additional Rules
As a STRATEGIC GAMBIT in each turning point after the first, select three friendly operatives. You cannot select operatives that are ignored for the kill op. Your opponent then selects two of those operatives to be your seekers for the turning point (if there are only one or two friendly operatives that aren’t incapacitated, they automatically become your seekers).

Victory Points
At the end of each turning point, for each objective marker that’s contested by one or more friendly seeker operatives that aren’t within control range of enemy operatives, you score 1VP. Note that each seeker must contest a different objective to score 2VP from this op per turning point.$op$),
    (8, 'Security', 'Secure Perimeter', $op$Reveal
As a STRATEGIC GAMBIT in the second turning point.

Victory Points
At the end of each turning point after the first, if no enemy operatives are wholly within your territory, you score 1VP.

At the end of each turning point after the first, if the total APL stat of friendly operatives within 1" of the centreline is greater than that of enemy operatives, you score 1VP.$op$),
    (9, 'Security', 'Ritual', $op$Reveal
When you first use this STRATEGIC GAMBIT.

Additional Rules
As a STRATEGIC GAMBIT in the second turning point, place your Ritual Site mission marker in the killzone. It must be placed wholly within your opponent’s territory, and it cannot be within 5" of a neutral killzone edge.

Whenever determining control of your Ritual Site marker, ignore friendly operatives within control range of enemy operatives (your opponent determines control normally).

Victory Points
At the end of each turning point after the first, if friendly operatives control your Ritual Site mission marker, you score 1VP; if this is true and no enemy operatives contest that marker, you score an additional 1VP.$op$),
    (10, 'Infiltration', 'Sabotage', $op$Reveal
The first time a friendly operative performs the Sabotage action.

Additional Rules
At the end of each turning point, each of your Sabotage mission markers enemy operatives control is disabled until friendly operatives control it.

Mission Action
Sabotage
1 APL

Place one of your Sabotage mission markers within the active operative’s control range, wholly within your opponent’s territory, and within 1" of Heavy terrain. It cannot be the same terrain feature that’s within 1" of another of your Sabotage mission markers, or in the same room if it’s in a killzone that uses the close quarters rules (e.g. Killzone: Tomb World).

An operative cannot perform this action during the first turning point, while within control range of an enemy operative, or if friendly operatives have already performed this action twice.

Victory Points
At the end of each turning point after the first, after determining disabled Sabotage markers, you score 1VP for each of your Sabotage markers that isn’t disabled.$op$),
    (11, 'Infiltration', 'Place Devices', $op$Reveal
The first time a friendly operative performs the Place Device action.

Additional Rules
Operatives can perform the Pick Up Marker action upon your Device mission markers. Whenever an operative does so, that mission marker is destroyed (remove it from the battle).

Mission Action
Place Device
1 APL

Place one of your Device mission markers within the active operative’s control range.

An operative cannot perform this action during the first turning point, while within control range of an enemy operative, or if there are already two of your Device mission markers in the killzone or being carried.

Victory Points
At the end of each turning point after the first, for each of your Device mission markers that’s in the killzone and within 4" of an enemy operative that contests an objective marker, you score 1VP. It cannot be the same enemy operative for both Device mission markers.$op$),
    (12, 'Infiltration', 'Intercept Enemy Plans', $op$Reveal
The first time a friendly operative performs the Intercept Enemy Plans action.

Mission Action
Intercept Enemy Plans
1 APL

Select one enemy operative that’s a valid target for and within 3" of the active operative. That enemy operative is intercepted until the end of the turning point and the active operative is now carrying one of your Plan mission markers.

An operative cannot perform this action during the first turning point, while within control range of an enemy operative, if it’s already carrying a marker, if friendly operatives have already performed this action twice during the turning point, or if the selected enemy operative is already intercepted.

Victory Points
At the end of each turning point, remove your Plan mission markers (including those being carried); for each that friendly operatives control when you do, you score 1VP.$op$)
)
insert into public.tac_ops (number, name, archetype_id, approved_ops_pack_id, description)
select ops.number, ops.name, archetypes.id, pack.id, ops.description
from ops
join archetypes on archetypes.name = ops.archetype_name
cross join pack
on conflict (name) do update
set number = excluded.number,
    archetype_id = excluded.archetype_id,
    approved_ops_pack_id = excluded.approved_ops_pack_id,
    description = excluded.description;
