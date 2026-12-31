---
date: 2026-12-30
short: Floor pickup replaces bench work
title: A new job, picking up trash from the floor
project: Mobile robot
---
The robot now has a different job. Instead of fetching tools from a low bench, it finds a piece of trash on the floor, picks it up, drives to a bin and drops it in.

**What it changes on the robot.** The first design put the shoulders level with a 30 cm bench. By calculation, the fingertips stop about 10 cm above the floor, so the shoulders will lean 45° forward and the head camera will point further down. The [check](https://github.com/Jaxsonb04/mobile-bot/blob/main/hardware/cad/floor-reach.md) shows what that gains and what still needs working out. The rest of the base keeps its parts. The LiDAR scans too high to see trash on the floor, so the cameras have to find it.

**What it changes in the tests.** The robot trains on about seven kinds of clean, dry, light trash, and three more are kept back. Known and unseen kinds are scored separately, so the result shows whether it learned the job or only the objects.

**New dates.** Parts will arrive in stages, so the base, my own electronics and the training work now overlap through 2027. The arms come last, starting in December 2027, and version 1 ends in March 2028. The [roadmap](../docs/roadmap.md) has every phase.
