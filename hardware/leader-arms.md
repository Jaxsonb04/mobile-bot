# Leader arms

The leader is the arm I move by hand to show the robot what to do. The robot arm copies it, and the recording becomes training data.

**Decided December 30, 2026:** the leaders stay plain SO-101 arms. The robot's arms get a new body, but the leader doesn't need one.

<img src="images/leader-arms.jpg" width="620" alt="Render of two SO-101 leader arms side by side">

## The leader I have

It can drive either robot arm as it is. The robot's arms keep the SO-101's joints and lengths, and the official leader file has the same positions for every joint up to the wrist.

It has to be calibrated again for each new arm, and the elbow is the one to watch. LeRobot sets each joint's zero at the middle of the range you sweep. The new elbow goes from -97° to 60°, while the leader's goes about 97° each way, so the two middles are 18.5° apart. The shoulder lift is off by about 2.5° for the same reason. The fix is to match the leader's saved range to the new arm's, as I did for the base and wrist in November.

This comes from the code and the design. It hasn't been tested on the arms.

## A second leader, maybe later

One leader drives one arm at a time. A second would let me move both at once, for tasks that need two hands. LeRobot already has a mode for it, `bi_so_leader`. The printed body can come from my current follower arm, once its servos have moved to the robot. This is optional and not decided.

## Setup

- With two leaders, the bases go 200 mm apart, the same as the robot's arms, both clamped to the desk.
- Each leader uses one USB port on the laptop and its own 5 V supply.
- The base gets driven first, with a gamepad, and stops. Then the leaders take over. The robot shouldn't drive with its arms out.
