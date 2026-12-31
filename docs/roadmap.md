<!-- Generated from site/content/project.mjs by `npm run build`. Edit it there. -->

# Roadmap

Status as of December 30, 2026: **0 of 23 pass tests met.** No part of the mobile base exists yet. The pictures are renders of the 3D design, and every number about it is a target or a calculation.

## Phase 1: One wheel

Jan 4 to Feb 21, 2027 · 7 weeks

**Understand a robot motor completely by making one turn with code I wrote.**

- **Build:** A brushless motor on the bench, driven by ST's motor board. It runs first on the open SimpleFOC library, then on my own field-oriented control code. A second board sends it commands over CAN. Then a finished robot actuator gets the same commands, and I compare the two.
- **Train:** Neural network basics and CS 185 homework 1, imitation learning, first in PyTorch and then in JAX.
- **Learn:** Three-phase motors, field-oriented control, current sensing, CAN bus, oscilloscope work.

Finished when:

- [ ] My code holds a slow target speed within 5% while a wood block presses on the wheel.
- [ ] The motor stops within 200 ms of the CAN cable being pulled.

## Phase 2: Rolling base

Feb 22 to Oct 31, 2027 · about 11 weeks of work

**Turn one wheel into a robot that drives, stops on command and knows where it is.**

- **Build:** Three wheel actuators on one CAN bus, a fused 24 V battery system, a hard-wired E-stop, a PLC that controls motor power, and a printed frame of my own design. A Raspberry Pi runs ROS 2 with a 50 Hz control loop, and a LiDAR maps the room.
- **Train:** Homework 2, then a small simulator of the base in JAX. A policy trained there with PPO drives the real robot to a point.
- **Learn:** Power budgets, wiring harnesses, PLC ladder logic, ROS 2, SLAM and navigation, failure analysis.

Finished when:

- [ ] Driving a 2 m square ends within 10 cm of the start.
- [ ] 30 minutes of driving gives no CAN errors.
- [ ] Pulling the CAN cable stops the wheels.
- [ ] The E-stop works 20 times out of 20, even with the PLC's output wired permanently on.
- [ ] The PLC trips on every fault in the failure list and stays off until it is reset.
- [ ] The robot maps a room and returns to a taped mark within 10 cm, 9 times out of 10.

## Phase 3: Own electronics

Mar 1 to Nov 30, 2027 · about 11 weeks of work

**Replace a bought motor board with one I designed, and give the gripper a sense of touch.**

- **Build:** My own brushless motor controller, drawn in KiCad, soldered, and brought up with a written test procedure. Then soft printed fingertips with magnets inside, and a small board that reads them.
- **Train:** Homework 3, then my own JAX training pipeline for a small robot policy, run as four processes on a Mac. It trains on 120 demonstrations from the arm project.
- **Learn:** Schematics and layout, first power-up on a current limit, acceptance testing, magnetic touch sensing.

Finished when:

- [ ] My board passes the same checklist as ST's and takes commands on the same CAN bus as the wheels.
- [ ] The fingertips detect slipping on objects they haven't felt before.
- [ ] A training run that is killed resumes and matches one that was never interrupted.

## Phase 4: Drive and grab

Dec 1, 2027 to Feb 13, 2028 · 11 weeks

**Do the whole job once: drive to a piece of trash, pick it up, drive to the bin and drop it in.**

- **Build:** A second arm goes together first, in my own printed body, so the working one stays whole until the new one is proven. Then both arms go on the base, with a camera on each wrist and one in the head. I record about 100 full runs by driving the robot myself, with about ten kinds of clean, light trash such as paper balls, cans and cups. I write the arms' forward and inverse kinematics, and calibrate the cameras.
- **Train:** Fine-tune π0.5 with the open openpi code. Train my own small policy with and without touch on the same data.
- **Learn:** Arm kinematics, camera calibration, mobile teleoperation, time-synced data, serving a model over a network.

Finished when:

- [ ] A repeatable score on 20 fixed layouts, three tries each.
- [ ] The delay from camera to action is measured.
- [ ] Each arm touches a point the camera picked within 2 cm, 8 times out of 10, and either one can pick up a piece of trash and drop it in the bin.
- [ ] Kinds of trash it trained on and kinds it has never seen are scored separately.
- [ ] With both arms mounted, the E-stop cuts power to the wheels and both arms 20 times out of 20.
- [ ] The same policy is scored with and without touch.

## Phase 5: Scale training

Aug 1 to Nov 30, 2027 · about 8 weeks of work

**Take training from one machine to several, and measure what it gains and costs.**

- **Build:** The phase 3 pipeline on 1, 2 and 4 rented GPUs, then on 16 TPU chips across four machines. A job queue over two small Kubernetes clusters, with priorities, fair sharing and a controller that picks where each job runs.
- **Train:** The training system is the project here. The arm project's demonstrations are the workload, so this phase doesn't have to wait for the new arms.
- **Learn:** Device meshes and sharding, multi-host startup, profiling, Slurm and Kubernetes, recovery from lost machines.

Finished when:

- [ ] A report with measured speed at each size, the bottleneck found, and the gain from fixing it.
- [ ] A multi-machine run recovers after losing a machine.
- [ ] A job finishes after its whole cluster is shut off.

## Phase 6: Learn from runs

Feb 14 to Mar 26, 2028 · 6 weeks

**Let the robot improve from its own attempts, and find out if it holds up with someone else using it.**

- **Build:** A two-week field trial with a real user who starts the robot from my checklist, reports faults and asks for changes.
- **Train:** Homework 5, then a small version of the published RECAP method: judge the robot's own runs, label what went better or worse than expected, and retrain once.
- **Learn:** Offline reinforcement learning, value functions, supporting a user, honest evaluation.

Finished when:

- [ ] A fair comparison with the phase 4 policy on the same layouts, whether or not the new one wins.
- [ ] Ten logged sessions with the trial user.
- [ ] A written answer from the user: signed off, or why not.

## Month by month

| Month | Build | Train | Done by month end |
| --- | --- | --- | --- |
| January 2027 | Write my own code to spin a motor | Neural network basics, homework 1 | The motor turns on my own code |
| February | Control it over CAN, compare it with the finished actuator | Homework 1 in JAX | One wheel holds its speed within 5% and stops if the cable is pulled |
| March | E-stop and fused motor power for one wheel | Start my JAX training pipeline | The E-stop cuts motor power 20 times out of 20 |
| April | Drive one actuator from ROS 2 on the Pi | Save and resume, homework 3 | A killed training run resumes with matching loss |
| May | Three actuators on one CAN bus, frame CAD, start my motor board | Four processes on my Mac, homework 2 | All three motors stop when the CAN cable is pulled |
| June | Print the frame and hubs, assemble the base, finish the board design | Simulate the base, train PPO, first rented GPU hours | All three wheels turn the right way with the base off the floor |
| July | Drive on a long power cable, solder my motor board | PPO on the real base, run launcher | A 2 m square ends within 10 cm of the start |
| August | Drive on the battery, bring up my motor board | Two small clusters on my Mac, start my scheduler | 30 minutes of driving with no CAN errors, and my own board spins a motor |
| September | LiDAR mapping, first 2 fault drills | My cluster scheduler | The robot returns to a mark within 10 cm, 9 times out of 10 |
| October | The PLC takes over motor power, weekly health report | Finish the scheduler, dashboards and alerts | The PLC trips on every fault, and the scheduler picks the right cluster 10 times out of 10 |
| November | Touch fingertips | 1, 2 and 4 GPUs, 16 TPU chips on 4 machines, slip detector | The fingertips detect slipping, and a four-machine run survives losing a machine |
| December | Print and build the new arm, mount it, calibrate cameras | Arm math, auto-scorer | The new arm hits a point the camera picked within 2 cm, 8 times out of 10 |
| January 2028 | Rebuild my current arm in its new body, record 100 trash runs, 2 more fault drills | My own small policy, with and without touch | Both arms work, and the 100 trash runs are recorded |
| February | 3 root cause reports, collect robot runs and my corrections | Fine-tune π0.5, homework 5 | The first full score on 20 layouts |
| March | Two-week field trial with a real user | Learn from robot runs, compare with February | My user signs off, and the case study is written |

## Version 2, April to October 2028

- **A complete robot joint:** The phase 1 motor, a printed gearbox, a position sensor and my own board, tested against the bought actuator.
- **A force-sensing finger:** Strain gauges and my own amplifier, within 5% of known weights.
- **Power electronics:** One half-bridge from two MOSFETs, then a 24 V to 5 V converter.
- **Training on managed Kubernetes:** The four-machine job on Google's GKE, with the cloud setup written in Terraform.
- **A custom kernel:** One slow operation rewritten in Pallas, JAX's kernel language, and compared with the compiler.
- **A scheduler at scale:** My scheduler run against 1,000 simulated machines.
- **My own position filter and map:** Compared with the ROS 2 tools they would replace.
- **Vision models:** A trash detector, so the robot can search a room, and a small vision transformer, both trained in JAX.

## What could go wrong

- **The first motor board may not work.** Phase 3 allows time for a second version. The bought board keeps the robot running until mine passes.
- **The shoulder mounts are only strong in a simulation.** They pass it with about twice the strength they need, but that is an estimate for a typical print. One gets pull-tested before I trust it.
- **The hands lead the robot.** Folded, they sit about 13 cm ahead of the bumper, above what the LiDAR sees and what the bumpers touch. It has to drive slowly and keep its distance from tables, people and pets.
- **The arms can hit the body.** Some bent poses push a hand into the shoulder. Joint limits alone don't stop that, so the software needs a collision check.
- **Learning from its own runs may not beat the first policy.** The result still counts if the comparison is fair, so the pass test asks for the comparison and not the win.
- **The hours are estimates.** The dates assume about 12 hours a week, with about ten weeks of slack. Spreading the parts over the build already moved the end of version 1 to March 2028. I'll compare the plan with my real pace after phase 1 and move them if needed.
