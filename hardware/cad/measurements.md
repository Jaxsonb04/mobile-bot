# Robot measurements, version 1 with two arms

Checked December 30, 2026 (Pacific). All sizes in mm. This is the first design, drawn for a 300 mm bench. The robot now picks up trash from the floor, so the arm mounts and the reach numbers below will change. Nothing has been built or measured by hand yet.

## Whole robot

| What | Value |
| --- | --- |
| Width across the wheels | 388 |
| Length, back wheel to front bumper | 345 |
| Height to the top of the head | 671 |
| Arm base height | 298, to match a 300 bench |
| Distance between the two arms | 200 |
| LiDAR beam height | 158 |
| Weight with both arms, empty hands | about 10.8 kg (estimate) |
| Shoulder to elbow | 116.0 |
| Elbow to wrist | 135.0 |
| Wrist to fingertip | 159.5 |

## Parts checked against the maker

| Part | Size in the model | Checked against |
| --- | --- | --- |
| RobStride EduLite 05 | 46 diameter x 44 long, pins 3 proud, 242 g | RobStride's manual and STEP file |
| Arduino Opta Lite | 70 x 88.9 x 61.2 deep, about 210 g | Arduino's STEP file |
| Bioenno 24 V 10 Ah battery | 214 x 84 x 89, 2.4 kg | Product page |
| RPLIDAR C1 | 55.6 x 55.6 x 41.3, 110 g | Slamtec's spec page |
| AndyMark 4 in DuraOmni wheel | 50.8 wide, 47.6 bolt circle, 268 g | Product page |
| Waveshare 2-CH CAN HAT+ | 65 x 56.5 | Product page |
| Waveshare Bus Servo Adapter (A) | 42 x 33 | Waveshare docs |
| Pololu 5 V and 6 V converters | 25.4 x 25.4 x 9.5 | Product page |
| Pololu 12 V converter | 17.8 x 20.3 x 8.8 | Product page |
| STS3215 servo | 45.4 x 24.8 x 39.6 with horns | Official SO-101 files |
| Arm joints | Every joint within 0.1 of the SO-101 | Official SO-101 URDF |

## Still an estimate

| What | Used in the model | How to settle it |
| --- | --- | --- |
| Omni wheel outside diameter | 101.6 (4 in) | AndyMark also lists 100. Measure a wheel |
| LiDAR beam height above its base | 32 | From Husarion's robot files, not Slamtec. Measure the window |
| Raspberry Pi 5 | 85 x 56, ports from memory | Measure the board with its cooler on |
| E-stop depth under the deck | 48.7 | IDEC XW datasheet. No E-stop has been chosen |
| Motor relay, fuse box, terminals, IMU, buttons | Typical sizes | Choose the parts, then update |
| Camera boards | 32 x 32, depth assumed | Measure the ones already owned |
| Printed part weights | 1.6 mm walls assumed | Weigh the first arm link |

## What the check changed

1. Each wheel motor overlapped its bracket by 3. Moved the motors in.
2. The battery is 89 tall but its door was 82. The door is now 93 tall and wraps the corner, and the battery moved forward 6.
3. The new elbow jammed when folded down past about 40 degrees. The forearm now has a relief, and the elbow folds to 60 degrees. The stock SO-101 goes to 97, so set this limit in software.
4. The moving finger cut through the hand. Fixed.
5. The Opta is 4 deeper than drawn. Buttons and E-stop moved so their undersides clear it and the terminals.
6. Added parts that were missing: two servo boards and the second arm's converter.
7. Overall width is 388, not the 393 given earlier.
8. The bottom of the lower shell was a separate piece from its sides. They are now one solid.

## Added on December 30

These came from a review of the design. They lower the risks; they don't remove them.

1. **Wheel guards:** a printed plate on the body behind each wheel. The gap there goes from 8.1 to 3.5, so a finger is less likely to get caught. The outer face of each wheel is still open.
2. **Battery straps:** two 25 mm straps over the battery, screwed to the base deck.
3. **Motor brackets and wheel guards in PETG** instead of PLA, because PLA softens at about 60 C.
4. **The E-stop cuts the arms too:** both 6 V arm converters take their power after the motor relay. The arms will drop when it's pressed, so keep hands out from under them. Size the relay and main fuse for the wheels and both arms together.

Also added: a place for a powered USB hub (90 x 40 x 16, a typical size) on the front of the DIN panel.

Shoulder limits: the shoulder lift should stay between -90 and 85 degrees (stock is -100 to 100).
The two body shells and the decks are wider than the 256 print bed, so they print in three sections.

## Calculated performance, not measured

- One arm can grasp close to straight down to about 21 cm past the bench edge. Both arms can do it together to about 15 cm.
- Tipping, both arms stretched forward with 300 g each: 8 degree slope. Arms folded: 21 degrees. Drive only with the arms folded.
- Lifting at 6 V, using 80 percent of the servo's stall torque: about 780 g at 5 cm past the bench edge, 350 g at 13 cm, 100 g at far reach. These are brief lifts, not long holds.

