# A mobile robot, built from the motor up

I built a [robot arm that puts tools away on its own](https://github.com/Jaxsonb04/so101-pi05), as far as it can reach. This project builds the robot that will carry it across the room: its electronics, its control code, and the training system that teaches it.

<p align="center">
  <img src="media/arm-first-pass.gif" width="640" alt="Overhead and wrist camera views of the robot arm putting three bit strips and a screwdriver into a toolbox by itself"><br>
  <sub>The arm that will ride on this robot, working on its own. November 10, 2026, sped up 3×.</sub>
</p>

## Where it stands

**December 30, 2026: designing the whole robot before building any of it.** No part of the mobile base exists yet, and 0 of 21 pass tests are met. Every number about the base is a target or a calculation.

| | |
| --- | --- |
| **Done** | Two robot arms built from parts, with one putting tools away on its own. A six-phase plan with measurable pass tests. The parts list for the first wheel. |
| **Now** | A full 3D design, to check reach, balance and space before anything is cut or printed. |
| **Next** | Phase 1, planned to start January 4, 2027: one brushless motor on the bench, turned by my own control code. |

## The robot

It drives to a low bench, picks up a tool, drives back and puts it in the toolbox.

- **Base:** three omni wheels on brushless actuators, 24 V power, CAN bus.
- **Brain:** a Raspberry Pi 5 with ROS 2, plus a LiDAR for mapping.
- **Safety:** a hard-wired E-stop, and a PLC that can only take motor power away.
- **Arm:** the SO-101 I already built, with touch-sensing fingertips to come.
- **Learning:** my own JAX training pipeline, and π0.5 fine-tuned on this robot's data.

For each major part, a bought version runs first. Then I build my own, and it goes on the robot only if it passes the same test. [More about the robot](docs/robot.md)

## Roadmap

| Phase | Goal | Planned for 2027 |
| --- | --- | --- |
| 1. One wheel | Make a motor turn with code I wrote | Jan 4 to Feb 21 |
| 2. Rolling base | Drive, stop safely, and know where it is | Feb 22 to May 9 |
| 3. Own electronics | Replace a bought motor board with my own, and add touch | May 10 to Jul 25 |
| 4. Drive and grab | Do the whole job once | Jul 26 to Sep 19 |
| 5. Scale training | Take training from one machine to several, and measure it | Sep 20 to Nov 14 |
| 6. Learn from runs | Improve from its own attempts, then a two-week trial with a real user | Nov 15 to Dec 26 |

A phase ends when its tests pass, not when the date arrives. [Every phase and its tests](docs/roadmap.md)

## In this repository

| Path | What it is |
| --- | --- |
| [docs/robot.md](docs/robot.md) | The planned robot, part by part |
| [docs/roadmap.md](docs/roadmap.md) | Six phases, their goals and pass tests, then version 2 |
| [docs/findings.md](docs/findings.md) | What I expected, what I found and what changed, including where I was wrong |
| [log/](log/) | Dated work log |
| [hardware/phase-1-parts.md](hardware/phase-1-parts.md) | Parts for the first wheel, and the limits to respect |
| [docs/month-by-month.png](docs/month-by-month.png) | The year on one page |
| [docs/plan-board.excalidraw](docs/plan-board.excalidraw) | The plan as six drawings. Open it at [excalidraw.com](https://excalidraw.com) |

## Credits

I do the building, wiring and testing by hand. I use Claude Code, an AI coding assistant, to research parts, check plans, and help write software and documentation.

Arm design by [TheRobotStudio](https://github.com/TheRobotStudio/SO-ARM100). π0.5 by [Physical Intelligence](https://github.com/Physical-Intelligence/openpi). Robot software from [Hugging Face LeRobot](https://github.com/huggingface/lerobot).
