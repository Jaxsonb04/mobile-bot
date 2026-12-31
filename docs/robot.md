# The planned robot

A small base on three wheels carries the SO-101 arm from the [first project](https://github.com/Jaxsonb04/so101-pi05). It drives to a low bench, picks up a tool, and brings it back to the toolbox.

This is the plan as of December 30, 2026. The full 3D design is being drawn now, and none of the base is built. Details here may change once the design is settled.

## At a glance

| | |
| --- | --- |
| **Job** | Drive to a low bench, pick up a tool, drive to the toolbox, drop it in |
| **Base** | Three 4-inch omni wheels, so it can move in any direction and turn on the spot |
| **Wheel motors** | Three brushless actuators with the gears, encoder and driver in one unit |
| **Arm** | SO-101: five joints and a gripper, already built |
| **Power** | 24 V LiFePO4 battery, fused at the pack |
| **Safety** | Hard-wired E-stop, plus a PLC that can only take motor power away |
| **Network** | CAN at 1 Mbps to the wheels |
| **Computer** | Raspberry Pi 5 with ROS 2 and a 50 Hz control loop |
| **Senses** | Wrist camera, forward camera, 2D LiDAR, motion sensor, touch fingertips |
| **Commands** | Nine numbers: six for the arm, three for the base |
| **Weight** | About 8 kg (calculated, not yet tested) |
| **Top speed** | About 1.1 m/s (calculated, not yet tested) |

## How it works

**Motor power.** The E-stop button opens the relay directly, whatever the software is doing.

1. **24 V battery:** A bought LiFePO4 pack
2. **Main fuse:** Right beside the pack
3. **Motor-power relay:** Closed only while the E-stop and the PLC both allow it
4. **Three wheel actuators:** Stop if commands stop

**Driving.** Every wheel runs its own fast control loop. The Pi only sends targets.

1. **LiDAR, cameras, motion sensor:** What the robot senses
2. **Raspberry Pi 5:** ROS 2, 50 targets a second
3. **CAN bus:** 1 Mbps
4. **Wheel actuators:** Position, speed and torque loops

**Learning.** The model is too large for the robot, so it runs on a rented GPU and answers over the network.

1. **Demonstrations:** I drive, the robot records
2. **Training:** JAX, on GPUs and TPUs
3. **Policy server:** Turns camera views into actions
4. **Robot:** Runs them, and is scored

## Safety

- **The E-stop never depends on software.** Its button breaks the coil circuit of the motor-power relay directly, so it works even if a program hangs or an output sticks on. Its pass test runs with the PLC's output wired permanently on.
- **The PLC can only take power away.** It brings the motors up in order, checks that the relay really opened and closed, watches the voltages and the computer's heartbeat, and stays off after a fault until someone presses reset. It is an ordinary controller, not a safety-rated one.
- **The wheels stop on silence.** If commands stop arriving, each wheel actuator is set to stop by itself. This gets tested on the bench first.

## Every major part

"My own" means I make my own version. "Proven" means I use a bought or open-source one and learn how it works.

### Hardware

| Part | Which | What I do | When |
| --- | --- | --- | --- |
| Frame and wheel hubs | My own | My own CAD, printed; later a gearbox and one machined part | Phase 2 |
| Motors and joints | My own | A brushless motor on the bench, then a complete joint | Phases 1, version 2 |
| Motor control electronics | My own | My own control code, then my own controller board | Phases 1, 3 |
| Power and safety | My own | 24 V system, fuses and E-stop. The battery pack is bought: a homemade lithium pack is a fire risk | Phase 2 |
| Machine control (PLC) | My own | Ladder logic that runs motor power and watches for faults | Phase 2 |

### Signals and sensing

| Part | Which | What I do | When |
| --- | --- | --- | --- |
| Communication | Proven | CAN, I2C, SPI and Ethernet, checked on the oscilloscope | Phases 1 to 3 |
| Firmware | My own | C and C++ on STM32 chips, with timeouts and tests | Phases 1 to 3 |
| Touch and force | My own | Printed fingertips that feel contact and slipping, then a force finger | Phases 3, version 2 |
| LiDAR and cameras | Proven | A 2D laser scanner low on the frame, and two cameras | Phases 2, 4 |

### Robot software

| Part | Which | What I do | When |
| --- | --- | --- | --- |
| ROS 2 | Proven | My own nodes on top, with every drive logged and replayable | Phase 2 |
| Mapping and navigation | Proven | slam_toolbox and Nav2 first, then my own filter and map | Phases 2, version 2 |
| Arm math | My own | Forward and inverse kinematics for the SO-101 | Phase 4 |
| Computer vision | My own | Camera calibration and tag tracking, then two small models | Phases 4, version 2 |

### Learning

| Part | Which | What I do | When |
| --- | --- | --- | --- |
| Robot data | My own | Demonstrations, time-synced recording, automatic checks | Phase 4 |
| Learning from demonstrations | My own | My own small policy, then a fine-tuned π0.5 | Phases 1, 3, 4 |
| Reinforcement learning | My own | PPO on the base, then learning from the robot's own runs | Phases 2, 3, 6 |
| Training infrastructure | My own | A JAX pipeline across several GPUs and TPUs, with job scheduling | Phases 3 to 5 |

## Bought first, then replaced by mine

A bought part runs first, so there is always a working robot and a known result to beat. Mine goes on only after it passes the same test.

| Part | Starts with | Then mine | Swapped in when |
| --- | --- | --- | --- |
| Motor control code | SimpleFOC on ST's motor board | My own control loops | Holds speed within 5% under load |
| Motor controller | ST's motor board | My own circuit board | Passes the same checklist as ST's |
| Machine control | OpenPLC's simulator | My own ladder program | Trips on every fault, stays off until reset |
| Touch sensor | The open eFlesh design | Printed fingertips and my own sensor board | Detects slipping on new objects |
| Training code | openpi | My own small JAX pipeline | Resumes after a kill with matching loss |
| Robot joint | The bought actuator | My motor, gearbox, sensor and board | Same tests, both results written down |

## Still open

- **Will the Pi's CAN board run at 1 Mbps?** Its page lists the Pi 5 but not a top speed. Test it with one actuator before building around it.
- **Will the LiDAR driver build on ROS 2 Lyrical?** The maker's driver lists this LiDAR but not this ROS version. Build it from source on the bench first.
- **Does OpenPLC run on the Arduino Opta without a paid license?** Its code suggests so. Confirm it in the editor before buying the Opta.
- **Is 8 kg right?** It comes from adding up part weights. The 3D design is the first real check.
