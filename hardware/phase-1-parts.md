# Phase 1 parts: one wheel

The first build is one brushless motor on the bench, turned by my own control code, then compared with a finished robot actuator. Parts were chosen on December 29, 2026.

| Part | Qty | What it does |
| --- | --- | --- |
| [SunnySky X4112S brushless motor, 340 KV](https://sunnyskyusa.com/products/x4212s) | 1 | The motor my code controls |
| [ST B-G431B-ESC1 motor board](https://www.st.com/en/evaluation-tools/b-g431b-esc1.html) | 2 | One drives the motor. The other runs on USB power and sends commands over CAN |
| [Grove AS5600 magnetic position sensor](https://www.seeedstudio.com/Grove-12-bit-Magnetic-Rotary-Position-Sensor-AS5600-p-4192.html) | 1 | Tells the code the motor's angle |
| Diametric magnet, 6 × 2.5 mm | 2 | Turns with the shaft so the sensor can read it |
| [RobStride EduLite 05 actuator](https://www.seeedstudio.com/Robostride-05-Edulite-Actuator-p-6667.html) | 1 | The finished actuator to compare against, and the same model planned for the wheels |
| Mean Well GST120A24 bench supply, 24 V 5 A | 1 | Power, through a 5 A fuse |

The motor mount, sensor holder and test wheel will be 3D-printed.

## Limits to respect

- **ST's motor board takes 25 V at most.** A full 24 V battery reaches about 29 V, so this board only ever runs on the bench supply.
- **The board's sensor connector supplies 5 V.** The sensor will be powered from 3.3 V so its signals match the chip.
- **Braking pushes energy back into the supply.** The code limits how fast it slows the motor, and the supply voltage goes on the scope.
- **At 24 V this motor can pass 8,000 rpm.** It is clamped down, never fitted with a propeller, and starts at a low speed limit.
- **Both ends of the CAN bus need their terminators switched on.** The signal is checked on the scope at 1 Mbps before anything depends on it.
