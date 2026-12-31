# Findings

What I expected, what I found and what changed, newest first.

## The first plan needed 930 hours, and the year has 612

December 29, 2026 · Mobile robot

- **Expected:** One year of work, with every custom part included.
- **Found:** Adding up my estimate for each task came to about 930 hours. At 12 hours a week, 51 weeks gives 612.
- **Changed:** Split into two versions. Version 1 is a complete robot by December 2027. The extra builds moved to 2028, and nothing was deleted.

## The arm can't reach a normal table

December 29, 2026 · Mobile robot

- **Expected:** Pick tools off a desk, as the fixed arm does.
- **Found:** The arm sits on a small, low base. A normal table top is out of its reach.
- **Changed:** The job now uses a bench about 30 cm high.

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
