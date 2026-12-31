# Direction-free local motor perception at coincident target

The current native presentation rejects a direction vector
when the contact target is at the actor's exact position. The
previous two fresh trajectories had all 703 peer-visible frames
during such contacts lost as unknown. A real body can still
move hands when manipulating something at its feet; direction
need not be recoverable from planar position. Preserve the
existing directed pose and recognizer without altering them.

Add a separate opt-in local numerical channel: an apparent
body-centered hand radius (distance from center, rotation
invariant) computed from the same already-authored physical
animation curve, not a class label or target ID. The simulation
host may read actual motor state to render the physical pose,
just as the existing renderer does; the actor only receives
numbers when body and conservative hand envelope are visible
and awake, same scene. No private peer action, duration, phase,
target ID, possession intent, or claimed physical hand angle
returned. No artificial facing direction. A masked/occluded
sample is unknown, not inactive. Do not add a learning action
rank in this experiment.

First test guard-level geometry and old direction preservation,
then exact matched native replay on existing calibrated fresh
source, starting with site0 where the failed availability choice
occurred. Compare prior behavior exactly, inspect previously
unavailable hand-motion samples with independent validation only
after sensing. Co-located multiple objects remain ambiguous;
local motion is not a claim to know which object another is
trying to manipulate. Future learned availability/attention
should use only personally experienced costs and visible cues.
