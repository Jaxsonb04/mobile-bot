# Can the robot pick trash up from the floor?

Checked December 30, 2026 (Pacific). Everything here is calculated from the 3D model. Nothing has been built or measured.

**Decision:** the shoulders lean forward. The CAD in this folder has the change. The table below is the first check, made before the final mount was drawn. The current numbers are in [measurements.md](measurements.md).

<img src="../images/floor-reach.jpg" width="760" alt="Side views of the first design, with fingertips 10 cm above the floor, and of the leaning shoulders, with fingertips on the floor">

## The first design can't do it

The lowest a fingertip gets in front of the robot is about 10 cm above the floor. The arms were placed for a 30 cm bench.

## The change

- Lean each arm's mount 45 degrees forward. The centre of its orange ring moves 20 mm forward and 26 mm down.
- Point the head camera 45 degrees down, instead of 32.

The body, wheels, electronics, arm links and servos stay the same. The mounts are printed parts, and the frame isn't printed until June 2027, so nothing already made has to change.

| | First design | Leaning shoulders |
| --- | --- | --- |
| Lowest fingertip in front | about 10 cm up | the floor |
| Floor one arm can grasp from, pointing at least 65 degrees down | none | 0.08 m² |
| Floor covered by either arm | none | 0.13 m² |
| Straight ahead of the robot | none | 3 to 23 cm past the bumper |
| Tipping slope, arms folded | 21 degrees | about 21 degrees |
| Tipping slope, both arms stretched out level with 300 g each | about 8 degrees | about 7 degrees |
| Tipping slope, both arms picking at far floor reach with 400 g each | can't reach | about 13 degrees |

<img src="../images/picking-up-trash.jpg" width="420" alt="Render of the robot picking up a can with one arm while the other holds a paper ball over a bin">

## Bin

- Use a bin up to 35 cm tall, standing on the floor and open at the top. The model had room for one 25 cm across, right in front of the bumper. It drops from about 6 cm above the rim.
- At 38 cm it still fits with little to spare. Above 40 cm it runs out of room.
- The arms can't drop into a bin carried on the top deck: no pose worked in the model.
- The LiDAR beam is about 16 cm up, so it can see a 35 cm bin but not trash on the floor.

## What it can pick up

- The jaws have room for things up to about 8 cm wide: cans, small bottles, crumpled paper and crumpled wrappers.
- Flat paper and flat wrappers are hard, because the fingertips can't get under them.
- Brief lifts, at 80 percent of the servos' stall torque: about 0.4 to 0.6 kg within 11 cm of the bumper, 0.23 kg at the farthest reach.
- Lifts it can hold longer, at 50 percent: about 130 g at 10 cm past the bumper, but only about 10 g at the farthest reach. An empty can is about 15 g, so drive close before picking.

## Cameras

- The robot's own body hides the floor closer than about 13 cm past the bumper from the head camera.
- The head camera can see the outer half of the pick area. The wrist cameras have to cover the nearer half.
- The third camera isn't bought yet. It needs at least 45 degrees of vertical view to see both the pick area and about 1.5 m ahead.

## What came after

The mount was then drawn properly and put through a stress simulation. The first version broke at 12 percent of the test load, and the body under it was too weak as well. Both were redesigned and now reach a safety factor of about 2 in the simulation. That is an estimate for a typical print, so a real mount gets pull-tested before it is trusted. Details are in [measurements.md](measurements.md).

The arms also got a new folded pose for driving. Their hands now sit about 13 cm ahead of the bumper, above what the LiDAR sees and what the bumpers touch.
