<!-- Generated from site/content/project.mjs by `npm run build`. Edit it there. -->

# Findings

What I expected, what I found and what changed, newest first.

## The first design stopped 10 cm above the floor

December 30, 2026 · Mobile robot

- **Expected:** The robot was designed to pick tools off a 30 cm bench, with its shoulders level with the bench top.
- **Found:** Its job is now picking up trash from the floor. By calculation, the fingertips of the first design stop about 10 cm above it.
- **Changed:** The shoulders now lean 45° forward and the head camera points further down. By calculation, the hands reach the floor from 3 to 23 cm past the bumper. Nothing had been printed yet, so the change cost drawing time only.

## The shoulder mount would have broken

December 30, 2026 · Mobile robot

- **Expected:** A hand calculation said the new leaning mount was strong enough.
- **Found:** A stress simulation showed it breaking at 12% of the test load, because its wall had thin spots. The body under it was too weak as well.
- **Changed:** Both were redesigned. In the simulation they now hold about twice the test load. That is an estimate for a typical print, so I'll pull-test a real one before trusting it.

## The finished drawing still had parts that didn't fit

December 30, 2026 · Mobile robot

- **Expected:** The 3D design looked right, so the sizes were probably right.
- **Found:** Checking it against the makers' drawings and pages showed otherwise. Each wheel motor cut 3 mm into its bracket, the battery was 7 mm taller than its door, and the new elbow jammed when folded past about 40°.
- **Changed:** All fixed in the CAD before printing anything. The elbow now folds to 60°, less than the original arm's 97°, so that limit goes into the software.

## With both arms out, a gentle ramp could tip it

December 30, 2026 · Mobile robot

- **Expected:** The battery sits low, so the robot should be steady in any pose.
- **Found:** By calculation, reaching forward with both arms and 300 g in each hand, it could tip on a 7° slope. With the arms folded, that rises to 20°.
- **Changed:** It drives only with its arms folded. That becomes a rule in the software.

## The E-stop left the arms running

December 30, 2026 · Mobile robot

- **Expected:** The red button cuts motor power, so everything stops.
- **Found:** In the first wiring plan it cut only the wheels. The arms had their own supply and would have kept moving.
- **Changed:** Both arm supplies now sit after the same relay. The catch is that the arms drop when the button is pressed.

## The LiDAR couldn't see the bench

December 30, 2026 · Mobile robot

- **Expected:** The LiDAR finds everything the robot could hit.
- **Found:** It scans one flat slice, 158 mm above the floor. The bench top is at 300 mm, so the scan passes underneath and sees only the legs.
- **Changed:** The body gets a second bumper at bench height, and the area under the bench was to be marked on the map as somewhere not to drive. The bench is gone from the job now, but the same blind spot covers trash lying on the floor, so the cameras have to find it.

## The first plan needed 930 hours, and the year has 612

December 29, 2026 · Mobile robot

- **Expected:** One year of work, with every custom part included.
- **Found:** Adding up my estimate for each task came to about 930 hours. At 12 hours a week, 51 weeks gives 612.
- **Changed:** Split into two versions. Version 1 is a complete robot. The extra builds moved to a second version in 2028, and nothing was deleted. Adding the second arm later moved the end of version 1 from December to January 2028, and spreading out the parts moved it to March.

## The arm can't reach a normal table

December 29, 2026 · Mobile robot

- **Expected:** Pick tools off a desk, as the fixed arm does.
- **Found:** The arm sits on a small, low base. A normal table top is out of its reach.
- **Changed:** The job now uses a bench about 30 cm high, and the shoulders were later placed level with it. The job has since moved to the floor, so the shoulders now lean forward.

## Same joints, different zero

December 30, 2026 · Mobile robot

- **Expected:** The new arms keep the SO-101's joints and lengths, so my leader arm can drive them without changes.
- **Found:** LeRobot puts zero at the middle of the range you sweep. The new elbow bends less than the leader's, so the two middles are 18.5° apart.
- **Changed:** The leader keeps its design. When I calibrate, I'll match its saved range to the new arm's. This comes from the code and the design, and hasn't been tried on the arms.

## A 24 V battery isn't always 24 V

December 29, 2026 · Mobile robot

- **Expected:** Run everything from the 24 V pack.
- **Found:** A full LiFePO4 pack reaches about 29 V. ST's motor board is listed at 25 V maximum, and the PLC at 27.6 V.
- **Changed:** ST's board only ever runs on the bench supply, the PLC gets its own 12 V converter, and my own motor board will be designed for at least 40 V.

## The sensor connector supplies 5 V, not 3.3 V

December 29, 2026 · Mobile robot

- **Expected:** Plug the position sensor straight into the motor board and run it at 3.3 V.
- **Found:** The board's sensor connector carries 5 V. The sensor accepts either, but its signals should match the chip's 3.3 V.
- **Changed:** The sensor will be powered from 3.3 V. Finding a safe place to take that from the board is on the list before first power-up.

## The new model won't run on my laptop

December 29, 2026 · Mobile robot

- **Expected:** Run the fine-tuned π0.5 on the Mac, as the arm project did.
- **Found:** The arm used LeRobot's version of the model. The openpi code is only tested on Ubuntu and needs an NVIDIA GPU.
- **Changed:** The policy will be served from a rented GPU, and the delay from camera to action becomes a pass test.

## One centimetre was too much to ask of hobby servos

December 29, 2026 · Mobile robot

- **Expected:** The arm hits a point the camera picked within 1 cm.
- **Found:** That is tighter than this arm's servos can be expected to repeat.
- **Changed:** Within 2 cm, 8 times out of 10.

## One of my own fixes was for a bug that wasn't there

December 5, 2026 · Robot arm

- **Expected:** The wrist moved by itself at startup, so I changed the order in which the software switches the motors on.
- **Found:** Checking against LeRobot's current code before sending the fix, I saw that my explanation didn't hold up. The shutdown bug I fixed at the same time was real, and LeRobot has since fixed it the same way.
- **Changed:** I corrected the public report and didn't send the pull request. The cause of the wrist movement is still unknown.

## The camera fault followed the camera, not the socket

November 11, 2026 · Robot arm

- **Expected:** Two cameras on one USB hub, so I blamed bandwidth.
- **Found:** The system log showed the wrist camera physically disconnecting 193 times in one evening. Swapping hub sockets moved nothing: the drops stayed with that camera.
- **Changed:** Replacing the camera and cable together fixed it. The same 10-minute soak test then ran clean.

## The model failed where it had no examples

November 10, 2026 · Robot arm

- **Expected:** 50 demonstrations looked like enough for a first model.
- **Found:** It never solved the right side of the table. Only 8% of the demonstrations had tools there.
- **Changed:** 103 new demonstrations raised that to 40%. The right side went from no tools to the best zone, 14 of 20.

## Zero is the middle of the sweep

November 8, 2026 · Robot arm

- **Expected:** Both arms calibrated the same way, yet 7° apart at the base.
- **Found:** LeRobot's source showed that a joint's zero isn't the pose you start from. It is the middle of the range you sweep.
- **Changed:** Matching the two ranges brought the arms to under 0.5° apart.
