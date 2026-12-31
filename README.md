# A mobile robot, built from the motor up

I built a [robot arm that puts tools away on its own](https://github.com/Jaxsonb04/so101-pi05), as far as it can reach. This project builds the robot that will take two of them across the room: its electronics, its control code, and the training system that teaches it.

<p align="center">
  <img src="media/robot.jpg" width="460" alt="Render of the robot: a white six-sided body on three omni wheels, two jointed arms at the front, and a camera head on a thin neck"><br>
  <sub>A render of the approved design. The base isn't built yet.</sub>
</p>

## Where it stands

**December 30, 2026: the design is approved, and nothing on the base is built yet.** 0 of 22 pass tests are met. Every number about the robot is a target or a calculation.

| | |
| --- | --- |
| **Done** | Two robot arms built from parts, with one putting tools away on its own. The whole robot designed in 3D. A six-phase plan with measurable pass tests. |
| **Now** | The last open sizes: a wheel, the camera boards and the Raspberry Pi need measuring by hand, and the E-stop and motor relay need choosing. |
| **Next** | Phase 1, planned to start January 4, 2027: one brushless motor on the bench, turned by my own control code. |

## The robot

It drives to a low bench, picks up a tool, drives back and puts it in the toolbox.

- **Arms:** two matching arms in my own printed bodies, keeping the joints and servos of the SO-101.
- **Base:** three omni wheels on brushless actuators, 24 V power, CAN bus.
- **Brain:** a Raspberry Pi 5 with ROS 2, a LiDAR for mapping, and three cameras.
- **Stopping:** a hard-wired E-stop that cuts the wheels and arms, and a PLC that can only take motor power away.
- **Learning:** my own JAX training pipeline, and π0.5 fine-tuned on this robot's data.

For each major part, a bought version runs first. Then I build my own, and it goes on the robot only if it passes the same test. [More about the robot](docs/robot.md)

<p align="center">
  <img src="media/arm-first-pass.gif" width="560" alt="Overhead and wrist camera views of the robot arm putting three bit strips and a screwdriver into a toolbox by itself"><br>
  <sub>The first arm working on its own. November 10, 2026, sped up 3×.</sub>
</p>

## Roadmap

| Phase | Goal | Planned |
| --- | --- | --- |
| 1. One wheel | Make a motor turn with code I wrote | Jan 4 to Feb 21 |
| 2. Rolling base | Drive, stop on command, and know where it is | Feb 22 to May 9 |
| 3. Own electronics | Replace a bought motor board with my own, and add touch | May 10 to Jul 25 |
| 4. Drive and grab | Build both arms and do the whole job once | Jul 26 to Oct 10 |
| 5. Scale training | Take training from one machine to several, and measure it | Oct 11 to Dec 5 |
| 6. Learn from runs | Improve from its own attempts, then a two-week trial with a real user | Dec 6 to Jan 16, 2028 |

A phase ends when its tests pass, not when the date arrives. [Every phase and its tests](docs/roadmap.md)

## In this repository

| Path | What it is |
| --- | --- |
| [docs/robot.md](docs/robot.md) | The planned robot, part by part |
| [docs/roadmap.md](docs/roadmap.md) | Six phases, their goals and pass tests, then version 2 |
| [docs/findings.md](docs/findings.md) | What I expected, what I found and what changed, including where I was wrong |
| [log/](log/) | Dated work log |
| [hardware/cad/](hardware/cad/) | The robot's CAD as Python (CadQuery), with STEP files and measurements |
| [site/](site/) | The project website. `npm i && npm run build`, then open `dist/` through a web server |
| [hardware/phase-1-parts.md](hardware/phase-1-parts.md) | Parts for the first wheel, and the limits to respect |
| [docs/month-by-month.png](docs/month-by-month.png) | The year on one page |
| [docs/plan-board.excalidraw](docs/plan-board.excalidraw) | The plan as six drawings. Open it at [excalidraw.com](https://excalidraw.com) |

## Credits

I do the building, wiring and testing by hand. I use Claude Code, an AI coding assistant, to research parts, draw the 3D design, check plans, and help write software and documentation.

Arm design by [TheRobotStudio](https://github.com/TheRobotStudio/SO-ARM100). π0.5 by [Physical Intelligence](https://github.com/Physical-Intelligence/openpi). Robot software from [Hugging Face LeRobot](https://github.com/huggingface/lerobot). Drawings made with and after [Anatomy](https://github.com/wheresryan22/anatomy) (MIT).
