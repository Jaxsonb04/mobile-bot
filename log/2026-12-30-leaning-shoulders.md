---
date: 2026-12-30
order: 1
short: A weak shoulder mount in simulation
title: The shoulders lean, and a simulation catches a weak mount
photo: job.webp | 1278 | 1169 | Render of the robot holding a crumpled paper over a trash bin with one arm, while the other picks an empty can up from the floor | A render of poses from the simulation
project: Mobile robot
---
The arms now reach the floor in the 3D design. Each shoulder leans 45° forward, and the head camera points 45° down. By calculation, the hands reach the floor from 3 to 23 cm past the bumper.

**A weak part, found before printing.** My hand calculation said the new mount was strong enough. A stress simulation showed it breaking at 12% of the test load, because its wall had thin spots. The body under it was too weak as well. Both were redesigned, and in the simulation they now hold about twice the test load. I'll pull-test a printed one before trusting it.

**A simulated pickup.** In simulation, the left arm picks up an empty can lying on its side and drops it in a 28 cm bin. The shoulder servo pushed harder than the real one can as the hand touched the can, so the real arm has to slow down first.

**What it costs.** Folded, the hands now sit about 13 cm ahead of the bumper, above what the LiDAR sees. The robot has to drive slowly and keep its distance. The [measurements](https://github.com/Jaxsonb04/mobile-bot/blob/main/hardware/cad/measurements.md) list what is still open.
