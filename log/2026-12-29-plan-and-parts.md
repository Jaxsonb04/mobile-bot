---
date: 2026-12-29
short: Choosing a base and setting scope
title: Choosing the robot, then cutting the plan in two
project: Mobile robot
---
My robot arm can put tools away, but only the ones it can reach. The next robot should drive to them.

**My own base, not a kit.** [LeKiwi](https://github.com/SIGRobotics-UIUC/LeKiwi) is an open-source base made for this arm, and it would have been faster. It drives its wheels with the same smart servos I already know. I chose to design my own with brushless actuators on a 24 V CAN network, because motors, power and control are what I want to learn.

**A bought part first, then my own.** For each major part, I run a proven version and measure it. Then I build mine, and it goes on the robot only if it passes the same test. There is always a working robot to compare against.

**Too much for one year.** I added up the hours for everything I wanted to build and got about 930. A year at 12 hours a week is 612. Version 1 is now a complete robot by the end of 2027, and the extra builds come after.

**Parts for the first wheel.** I settled the list for phase 1: a brushless motor, two ST motor boards, a magnetic position sensor, a bench supply, and one finished actuator to compare my work with. Checking the data sheets caught two voltage problems early. Both are in the [findings](../docs/findings.md).
