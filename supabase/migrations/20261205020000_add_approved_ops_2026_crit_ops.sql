with pack as (
  select id
  from public.approved_ops_packs
  where year = 2026
),
ops (number, name, description) as (
  values
    (4, 'Align Data-Spirits', $op$Additional Rules
In the Ready step of each turning point after the first, each objective marker that’s controlled by friendly operatives becomes aligned to your kill team for this turning point.

Mission Action
Convert Data-Spirit
1AP

One objective marker the active operative controls which is aligned to your opponent is no longer aligned.
Alternatively, one objective marker the active operative controls which is not aligned becomes aligned to your kill team for that turning point.
An operative cannot perform this action during the first turning point, or while within control range of an enemy operative.

Victory Points
At the end of each turning point after the first, for each objective marker that’s aligned to your kill team, you score 1VP.

You cannot score more than 2VP from this op per turning point.$op$),
    (5, 'Sacred Ground', $op$Additional Rules
At the end of each turning point after the first, each objective marker friendly operatives control that isn’t consecrated becomes consecrated by friendly operatives.

Mission Action
Desecrate
1AP

One objective marker the active operative controls that is consecrated by enemy operatives is no longer consecrated.
An operative cannot perform this action during the first turning point, if an enemy operative contests that marker, or while within control range of an enemy operative.

Victory Points
At the end of each turning point, after consecrating objective markers, you score 1VP for each objective marker friendly operatives control that is consecrated by friendly operatives.

Whenever a friendly operative performs the Desecrate action, you score 1VP.$op$),
    (6, 'Key Extraction', $op$Mission Action
Extract Key
1AP

If the active operative controls your opponent’s objective marker, it’s now carrying your Key mission marker. Friendly operatives can perform the Pick Up Marker action upon your Key mission marker for the remainder of the battle. Whenever an operative is carrying your Key mission marker, it cannot perform the Dash action or be removed and set up again more than 6" away.
An operative cannot perform this action during the first turning point, while within control range of an enemy operative, or if a friendly operative has already performed this action during the battle.

Victory Points
At the end of each turning point after the first, if friendly operatives control more objective markers than enemy operatives do, you score 1VP.

Whenever a friendly operative performs the Extract Key action, you score 1VP.

At the end of the battle, if friendly operatives contest your Key mission marker (or your opponent’s objective marker if friendly operatives didn’t perform the Extract Key action), you score 1VP; if they control it, you score 2VP instead.$op$),
    (7, 'Signal Pulse', $op$Mission Action
Direct Signal
1AP

One objective marker the active operative controls is activated for this turning point.
An operative cannot perform this action during the first turning point, while within control range of an enemy operative, if a friendly operative has performed this action during this turning point, or if that objective marker is activated.

Victory Points
Whenever a friendly operative performs the Direct Signal action, if friendly operatives control 2 objective markers, you score 1VP; if friendly operatives control 3 objective markers, you score 2VP instead.

At the end of each turning point after the first, if friendly operatives control any activated objective markers, you score 1VP.$op$),
    (8, 'Unlock Archeotech', $op$Additional Rules
Each player’s objective marker starts the battle with that player’s Unlock token.

Mission Action
Input Code
1AP

If the active operative controls your objective marker, remove your Unlock token from it and assign it to either the centre objective marker or your opponent’s objective marker.
An operative cannot perform this action during the first turning point, or while within control range of an enemy operative.

Victory Points
At the end of each turning point after the first, if friendly operatives control more objective markers than enemy operatives do, you score 1VP.

The first time a friendly operative performs the Input Code action during the battle, you score 1VP if you assign your Unlock token to the centre objective marker, or 2VP if you assign it to your opponent’s objective marker.

At the end of the battle, if friendly operatives control an objective marker with your Unlock token, you score 2VP if it’s the centre objective marker, or 3VP if it’s your opponent’s objective marker.$op$),
    (9, 'Sequence Code', $op$Additional Rules
In the Ready step of each turning point after the first, starting with the player with initiative, the players each assign one Code number to their objective marker, then the player with initiative assigns one to the centre objective. Each Code number must be between 1 and 6, and a player cannot assign a Code number which has already been assigned this turning point.

At the end of each turning point, remove each Code number from objective markers friendly operatives control and set it aside into your Code Sequence. Then, remove Code numbers from objective markers (if any).

Victory Points
At the end of the battle, remove any duplicated numbers in your Code Sequence and arrange them from lowest to highest.

Then you score VP equal to the highest continuous straight of numbers remaining. For example, if your Code Sequence consists of the numbers 1, 6, 4, 5, 5, you would score 3VP.$op$)
)
insert into public.crit_ops (number, name, approved_ops_pack_id, description)
select ops.number, ops.name, pack.id, ops.description
from ops
cross join pack
on conflict (name) do update
set number = excluded.number,
    approved_ops_pack_id = excluded.approved_ops_pack_id,
    description = excluded.description;
