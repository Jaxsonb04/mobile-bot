# Robot measurements, version 1 with two arms

Updated December 30, 2026 (Pacific). All sizes in mm. The shoulders now lean forward so the arms reach the floor. Nothing has been built or measured by hand yet.

The job is picking trash up from the floor and putting it in a bin that stands in the room. The first version was made for a 300 mm bench. Its [dimensions](../images/first-design-dimensions.jpg) are kept for comparison.

## Whole robot

| What | Value |
| --- | --- |
| Width across the wheels | 388 |
| Length, back wheel to front bumper | 345 |
| Length with the arms folded for driving | about 470: the hands reach about 130 past the bumper |
| Height to the top of the head | 671 |
| Arm mounts | lean 45 degrees forward, ring center 335 up and 95 ahead of the robot's center |
| Head camera | tilted 45 degrees down |
| Distance between the two arms | 200 |
| LiDAR beam height | 158 |
| Weight with both arms, empty hands | about 11.1 kg (estimate) |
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

## Safety changes, December 30

These came from a review of the design. They lower the risks; they don't remove them.

1. **Wheel guards:** a printed plate on the body behind each wheel. The gap there goes from 8.1 to 3.5, so a finger is less likely to get caught. The outer face of each wheel is still open.
2. **Battery straps:** two 25 mm straps over the battery, screwed to the base deck.
3. **Motor brackets and wheel guards in PETG** instead of PLA, because PLA softens at about 60 C.
4. **The E-stop cuts the arms too:** both 6 V arm converters take their power after the motor relay. The arms will drop when it's pressed, so keep hands out from under them. Size the relay and main fuse for the wheels and both arms together. Hold the arm converters off with their enable pins until the relay has closed, so they don't draw power through the slow-charge resistor.

Also added: a place for a powered USB hub (90 x 40 x 16, a typical size) on the front of the DIN panel.

Shoulder limits: the shoulder lift should stay between -90 and 85 degrees (stock is -100 to 100).
The two body shells and the decks are wider than the 256 print bed, so they print in three sections.

## The leaning shoulder mounts

- Printed in PETG, 169 g each with solid walls. 4 mm walls, a 9 mm floor and a 9 mm plate that holds the first servo.
- Four M3 screws go up through the body into heat-set inserts in the mount's floor. The servo cable passes through a 20 mm hole into the body. The arm cables come in through a 13 mm hole at the back.
- The body under each mount now has a 12 mm cap and a thicker ring below it.
- **Stress simulation:** 30 N pushing down 300 mm in front of the mount for a moment, at 40 C. That is about three times the arm's normal load. The first version failed: the mount broke at 0.12 times this load, because its wall had thin spots, and the body under it at 0.48 times. Now the mount reaches a safety factor of 2.33 and the body 2.07, against a target of 2.
- These are estimates for a typical print (2 walls, 15 percent infill). A poor print could still break at this load. Print the mounts with 4 or more walls and at least 40 percent infill, and pull-test one before trusting it.
- Not covered: repeated loads, the screws and inserts, and somebody lifting the robot by an arm. Never lift it by the arms.

## Calculated performance, not measured

- **Floor reach:** straight ahead, 30 to 230 past the bumper. One arm covers 0.08 square meters, and the two together 0.13.
- **Bin:** up to 350 tall, open at the top, standing on the floor. The arms can't drop into a bin on the top deck.
- **Simulated pickup:** the left arm picks up an empty can lying on its side and drops it in a 280 bin next to the robot. A full-size can standing up can only be held by its top edge. In the simulation the shoulder servo briefly pushed 2 N m as the hand touched the can, more than the real servo's limit of about 1.6, so the real arm must slow down before it touches.
- **Gripper:** opens to about 80. Flat paper and wrappers are hard to pick up. Wide things need grippy pads on the fingers.
- **Lifting at 6 V:** brief lifts at 80 percent of stall torque are 400 to 600 g within 110 of the bumper and 230 g at far reach. Lifts it can hold longer, at 50 percent, are about 130 g at 100 past the bumper and only about 10 g at far reach.
- **Tipping:** 20 degree slope with the arms folded, 12 with one arm stretched out holding 300 g, 7 with both.
- **Braking:** with both arms stretched out and loaded, slowing down at just 1.2 m/s2 could tip it. Folded, it takes about 3.7. The software must refuse to drive unless both arms are folded.
- **Folded pose for driving:** pan 0, shoulder lift -85, elbow 44, wrist 88, roll 0, gripper 10 degrees.
- **Head camera:** sees the floor from about 130 past the bumper outward. The wrist cameras cover the nearer part. The third camera needs at least 45 degrees of vertical view.

## What the review of the leaning design found

These are open. They need software limits, tests or a choice.

1. **The hands lead the robot.** Folded, they are 130 ahead of the bumper and 300 to 500 up, above what the LiDAR sees (158) and what the bumpers touch. Drive slowly, and make the map keep the robot at least 200 back from tables, people and pets.
2. **The E-stop lets the arms fall.** Leaning mounts mean they fall forward to the floor. Keep feet and hands clear in front.
3. **The arms can hit the body.** With the elbow bent, the shoulder can push the hand into the mount and body. Joint limits alone don't stop this, so the software needs a collision check, and fingers must stay out of that gap.
4. **Trash can be sharp, wet or a battery.** Start with clean, empty, soft trash.

Someone qualified should look over the finished robot before it runs around other people.
