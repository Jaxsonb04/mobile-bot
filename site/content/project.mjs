// The single source for the site, and the Markdown in docs/.
// Change status here, then run `npm run build`.

export const site = {
  title: "Mobile robot",
  author: "Jaxson Bie",
  github: "https://github.com/Jaxsonb04",
  repo: "https://github.com/Jaxsonb04/mobile-bot",
  repoPublic: false, // While the repo is private, the pages leave out links to it. Set to true once it is public.
  armRepo: "https://github.com/Jaxsonb04/so101-pi05",
  asOf: "2026-12-30",
};

export const status = {
  headline: "The design is finished. Nothing on the base is built yet",
  done: [
    ["Two robot arms, built from parts", "One learned to put tools away on its own. Its servos will move into this robot."],
    ["A 3D design that reaches the floor", "Every part is placed, and the main sizes are checked against the makers' drawings and pages. The shoulders now lean 45° forward, and a simulated arm picks up an empty can and drops it in a bin."],
    ["A plan with pass tests", "Six phases, each with measurable tests written before the work starts."],
  ],
  now: [["The last open sizes", "A wheel, the camera boards and the Raspberry Pi still need measuring by hand, and the E-stop and motor relay need choosing."]],
  next: [["One wheel on the bench", "Phase 1 is planned to start January 4, 2027: one brushless motor, turned by my own control code."]],
  not: "No part of the mobile base exists yet. The pictures are renders of the 3D design, and every number about it is a target or a calculation.",
};

// Set met: true on a test only when the result is written up in log/.
export const phases = [
  {
    id: 1, name: "One wheel", from: "2027-01-04", to: "2027-02-21", weeks: 7, state: "planned",
    goal: "Understand a robot motor completely by making one turn with code I wrote.",
    build: "A brushless motor on the bench, driven by ST's motor board. It runs first on the open SimpleFOC library, then on my own field-oriented control code. A second board sends it commands over CAN. Then a finished robot actuator gets the same commands, and I compare the two.",
    learn: ["Three-phase motors", "field-oriented control", "current sensing", "CAN bus", "oscilloscope work"],
    train: "Neural network basics and CS 185 homework 1, imitation learning, first in PyTorch and then in JAX.",
    tests: [
      { t: "My code holds a slow target speed within 5% while a wood block presses on the wheel." },
      { t: "The motor stops within 200 ms of the CAN cable being pulled." },
    ],
  },
  {
    id: 2, name: "Rolling base", from: "2027-02-22", to: "2027-10-31", weeks: 11, state: "planned",
    goal: "Turn one wheel into a robot that drives, stops on command and knows where it is.",
    build: "Three wheel actuators on one CAN bus, a fused 24 V battery system, a hard-wired E-stop, a PLC that controls motor power, and a printed frame of my own design. A Raspberry Pi runs ROS 2 with a 50 Hz control loop, and a LiDAR maps the room.",
    learn: ["Power budgets", "wiring harnesses", "PLC ladder logic", "ROS 2", "SLAM and navigation", "failure analysis"],
    train: "Homework 2, then a small simulator of the base in JAX. A policy trained there with PPO drives the real robot to a point.",
    tests: [
      { t: "Driving a 2 m square ends within 10 cm of the start." },
      { t: "30 minutes of driving gives no CAN errors." },
      { t: "Pulling the CAN cable stops the wheels." },
      { t: "The E-stop works 20 times out of 20, even with the PLC's output wired permanently on." },
      { t: "The PLC trips on every fault in the failure list and stays off until it is reset." },
      { t: "The robot maps a room and returns to a taped mark within 10 cm, 9 times out of 10." },
    ],
  },
  {
    id: 3, name: "Own electronics", from: "2027-03-01", to: "2027-11-30", weeks: 11, state: "planned",
    goal: "Replace a bought motor board with one I designed, and give the gripper a sense of touch.",
    build: "My own brushless motor controller, drawn in KiCad, soldered, and brought up with a written test procedure. Then soft printed fingertips with magnets inside, and a small board that reads them.",
    learn: ["Schematics and layout", "first power-up on a current limit", "acceptance testing", "magnetic touch sensing"],
    train: "Homework 3, then my own JAX training pipeline for a small robot policy, run as four processes on a Mac. It trains on 120 demonstrations from the arm project.",
    tests: [
      { t: "My board passes the same checklist as ST's and takes commands on the same CAN bus as the wheels." },
      { t: "The fingertips detect slipping on objects they haven't felt before." },
      { t: "A training run that is killed resumes and matches one that was never interrupted." },
    ],
  },
  {
    id: 4, name: "Drive and grab", from: "2027-12-01", to: "2028-02-13", weeks: 11, state: "planned",
    goal: "Do the whole job once: drive to a piece of trash, pick it up, drive to the bin and drop it in.",
    build: "A second arm goes together first, in my own printed body, so the working one stays whole until the new one is proven. Then both arms go on the base, with a camera on each wrist and one in the head. I record about 100 full runs by driving the robot myself, with about ten kinds of clean, light trash such as paper balls, cans and cups. I write the arms' forward and inverse kinematics, and calibrate the cameras.",
    learn: ["Arm kinematics", "camera calibration", "mobile teleoperation", "time-synced data", "serving a model over a network"],
    train: "Fine-tune π0.5 with the open openpi code. Train my own small policy with and without touch on the same data.",
    tests: [
      { t: "A repeatable score on 20 fixed layouts, three tries each." },
      { t: "The delay from camera to action is measured." },
      { t: "Each arm touches a point the camera picked within 2 cm, 8 times out of 10, and either one can pick up a piece of trash and drop it in the bin." },
      { t: "Kinds of trash it trained on and kinds it has never seen are scored separately." },
      { t: "With both arms mounted, the E-stop cuts power to the wheels and both arms 20 times out of 20." },
      { t: "The same policy is scored with and without touch." },
    ],
  },
  {
    id: 5, name: "Scale training", from: "2027-08-01", to: "2027-11-30", weeks: 8, state: "planned",
    goal: "Take training from one machine to several, and measure what it gains and costs.",
    build: "The phase 3 pipeline on 1, 2 and 4 rented GPUs, then on 16 TPU chips across four machines. A job queue over two small Kubernetes clusters, with priorities, fair sharing and a controller that picks where each job runs.",
    learn: ["Device meshes and sharding", "multi-host startup", "profiling", "Slurm and Kubernetes", "recovery from lost machines"],
    train: "The training system is the project here. The arm project's demonstrations are the workload, so this phase doesn't have to wait for the new arms.",
    tests: [
      { t: "A report with measured speed at each size, the bottleneck found, and the gain from fixing it." },
      { t: "A multi-machine run recovers after losing a machine." },
      { t: "A job finishes after its whole cluster is shut off." },
    ],
  },
  {
    id: 6, name: "Learn from runs", from: "2028-02-14", to: "2028-03-26", weeks: 6, state: "planned",
    goal: "Let the robot improve from its own attempts, and find out if it holds up with someone else using it.",
    build: "A two-week field trial with a real user who starts the robot from my checklist, reports faults and asks for changes.",
    learn: ["Offline reinforcement learning", "value functions", "supporting a user", "honest evaluation"],
    train: "Homework 5, then a small version of the published RECAP method: judge the robot's own runs, label what went better or worse than expected, and retrain once.",
    tests: [
      { t: "A fair comparison with the phase 4 policy on the same layouts, whether or not the new one wins." },
      { t: "Ten logged sessions with the trial user." },
      { t: "A written answer from the user: signed off, or why not." },
    ],
  },
];

// The plan month by month: build, train, and what should be done by the end of it.
export const months = [
  ["January 2027", "Write my own code to spin a motor", "Neural network basics, homework 1", "The motor turns on my own code"],
  ["February", "Control it over CAN, compare it with the finished actuator", "Homework 1 in JAX", "One wheel holds its speed within 5% and stops if the cable is pulled"],
  ["March", "E-stop and fused motor power for one wheel", "Start my JAX training pipeline", "The E-stop cuts motor power 20 times out of 20"],
  ["April", "Drive one actuator from ROS 2 on the Pi", "Save and resume, homework 3", "A killed training run resumes with matching loss"],
  ["May", "Three actuators on one CAN bus, frame CAD, start my motor board", "Four processes on my Mac, homework 2", "All three motors stop when the CAN cable is pulled"],
  ["June", "Print the frame and hubs, assemble the base, finish the board design", "Simulate the base, train PPO, first rented GPU hours", "All three wheels turn the right way with the base off the floor"],
  ["July", "Drive on a long power cable, solder my motor board", "PPO on the real base, run launcher", "A 2 m square ends within 10 cm of the start"],
  ["August", "Drive on the battery, bring up my motor board", "Two small clusters on my Mac, start my scheduler", "30 minutes of driving with no CAN errors, and my own board spins a motor"],
  ["September", "LiDAR mapping, first 2 fault drills", "My cluster scheduler", "The robot returns to a mark within 10 cm, 9 times out of 10"],
  ["October", "The PLC takes over motor power, weekly health report", "Finish the scheduler, dashboards and alerts", "The PLC trips on every fault, and the scheduler picks the right cluster 10 times out of 10"],
  ["November", "Touch fingertips", "1, 2 and 4 GPUs, 16 TPU chips on 4 machines, slip detector", "The fingertips detect slipping, and a four-machine run survives losing a machine"],
  ["December", "Print and build the new arm, mount it, calibrate cameras", "Arm math, auto-scorer", "The new arm hits a point the camera picked within 2 cm, 8 times out of 10"],
  ["January 2028", "Rebuild my current arm in its new body, record 100 trash runs, 2 more fault drills", "My own small policy, with and without touch", "Both arms work, and the 100 trash runs are recorded"],
  ["February", "3 root cause reports, collect robot runs and my corrections", "Fine-tune π0.5, homework 5", "The first full score on 20 layouts"],
  ["March", "Two-week field trial with a real user", "Learn from robot runs, compare with February", "My user signs off, and the case study is written"],
];

// state: "done" | "now" | "planned". The six phases come from the list above.
export const timeline = [
  { name: "Robot arms", from: "2026-10-03", to: "2026-11-15", state: "done", href: "arm.html" },
  { name: "Design", from: "2026-12-29", to: "2027-01-03", state: "now", href: "log.html" },
  ...phases.map(({ id, name, from, to, state }) => ({ name, from, to, state, href: `roadmap.html#phase-${id}` })),
  { name: "Version 2", from: "2028-04-01", to: "2028-10-07", state: "planned", href: "roadmap.html#version-2" },
];

export const version2 = [
  ["A complete robot joint", "The phase 1 motor, a printed gearbox, a position sensor and my own board, tested against the bought actuator."],
  ["A force-sensing finger", "Strain gauges and my own amplifier, within 5% of known weights."],
  ["Power electronics", "One half-bridge from two MOSFETs, then a 24 V to 5 V converter."],
  ["Training on managed Kubernetes", "The four-machine job on Google's GKE, with the cloud setup written in Terraform."],
  ["A custom kernel", "One slow operation rewritten in Pallas, JAX's kernel language, and compared with the compiler."],
  ["A scheduler at scale", "My scheduler run against 1,000 simulated machines."],
  ["My own position filter and map", "Compared with the ROS 2 tools they would replace."],
  ["Vision models", "A trash detector, so the robot can search a room, and a small vision transformer, both trained in JAX."],
];

export const risks = [
  ["The first motor board may not work", "Phase 3 allows time for a second version. The bought board keeps the robot running until mine passes."],
  ["The shoulder mounts are only strong in a simulation", "They pass it with about twice the strength they need, but that is an estimate for a typical print. One gets pull-tested before I trust it."],
  ["The hands lead the robot", "Folded, they sit about 13 cm ahead of the bumper, above what the LiDAR sees and what the bumpers touch. It has to drive slowly and keep its distance from tables, people and pets."],
  ["The arms can hit the body", "Some bent poses push a hand into the shoulder. Joint limits alone don't stop that, so the software needs a collision check."],
  ["Learning from its own runs may not beat the first policy", "The result still counts if the comparison is fair, so the pass test asks for the comparison and not the win."],
  ["The hours are estimates", "The dates assume about 12 hours a week, with about ten weeks of slack. Spreading the parts over the build already moved the end of version 1 to March 2028. I'll compare the plan with my real pace after phase 1 and move them if needed."],
];

export const specs = [
  ["Job", "Find a piece of trash on the floor, pick it up, drive to a trash bin, drop it in"],
  ["Size", "388 mm wide, 345 mm long and 671 mm tall. About 470 mm long with the arms folded for driving", "from the 3D design"],
  ["Weight", "About 11.1 kg", "calculated"],
  ["Base", "Three 4-inch omni wheels, so it can move in any direction and turn on the spot"],
  ["Wheel motors", "Three brushless actuators with the gears, encoder and driver in one unit"],
  ["Top speed", "About 1.1 m/s", "calculated"],
  ["Arms", "Two matching arms in my own printed bodies, each with five joints and a gripper. They keep the joint layout and servos of the SO-101"],
  ["Reach", "The floor from 3 to 23 cm past the bumper, and a bin up to 35 cm tall", "calculated"],
  ["Tipping", "On a 20° slope with the arms folded, or 7° with both stretched out and holding 300 g each", "calculated"],
  ["Power", "24 V LiFePO4 battery, fused at the pack"],
  ["Stopping", "Hard-wired E-stop that cuts the wheels and the arms, plus a PLC that can only take motor power away"],
  ["Network", "CAN at 1 Mbps to the wheels"],
  ["Computer", "Raspberry Pi 5 with ROS 2 and a 50 Hz control loop"],
  ["Senses", "A camera in the head and one on each wrist, a 2D LiDAR, a motion sensor, touch fingertips"],
  ["Commands", "Fifteen numbers: six for each arm, three for the base"],
];

// Where each number sits on the opened-up renders, as a part name from the CAD.
export const inside = {
  front: [
    ["Head camera", "Head camera lens", "Looks 45° down to find trash and the bin."],
    ["Wrist camera", "arm1 Wrist camera lens", "One on each arm, so the robot sees the object up close as the gripper closes."],
    ["Leaning shoulder", "arm1 Shoulder mount", "Tilts the whole arm 45° forward, so the hand reaches the floor."],
    ["Raspberry Pi 5", "Raspberry Pi 5", "Runs ROS 2 and sends the wheels 50 targets a second.", 1, -1.5],
    ["LiDAR", "LiDAR head", "Turns in the open gap around the body, 158 mm above the floor, to map the room.", -0.2, 3.2],
    ["Wheel actuator", "Wheel actuator 3", "Motor, gears, encoder and driver in one unit, on the CAN bus."],
    ["Omni wheel", "Omni wheel 1", "Rolls forward like a normal wheel and slides sideways on its rollers."],
  ],
  back: [
    ["E-stop", "E-stop button", "Cuts power to the wheels and arms directly, with no software in between.", 0, -4.5],
    ["Start and reset", "Start button", "After a fault, motor power stays off until someone presses reset.", 0, -2.5],
    ["PLC", "PLC, Arduino Opta", "Watches the voltages, the relay and the computer's heartbeat. Visible through the rear window."],
    ["Motor relay", "Motor relay", "Closed only while the E-stop and the PLC both allow it."],
    ["Battery", "24 V battery", "24 V, 10 Ah and 2.4 kg, as low as it can go to keep the robot steady. It slides out through a side door."],
  ],
};

export const chains = [
  { name: "Motor power", why: "The E-stop button opens the relay directly, whatever the software is doing.",
    steps: [["24 V battery", "A bought LiFePO4 pack"], ["Main fuse", "Right beside the pack"], ["Motor-power relay", "Closed only while the E-stop and the PLC both allow it"], ["Wheels and arms", "The wheels also stop if commands stop"]] },
  { name: "Driving", why: "Every wheel runs its own fast control loop. The Pi only sends targets.",
    steps: [["LiDAR, cameras, motion sensor", "What the robot senses"], ["Raspberry Pi 5", "ROS 2, 50 targets a second"], ["CAN bus", "1 Mbps"], ["Wheel actuators", "Position, speed and torque loops"]] },
  { name: "Learning", why: "The model is too large for the robot, so it runs on a rented GPU and answers over the network.",
    steps: [["Demonstrations", "I drive, the robot records"], ["Training", "JAX, on GPUs and TPUs"], ["Policy server", "Turns camera views into actions"], ["Robot", "Runs them, and is scored"]] },
];

// depth: "build" = I make my own version. "use" = I work with a proven one.
export const parts = [
  ["Hardware", [
    ["Frame and wheel hubs", "build", "My own CAD, printed; later a gearbox and one machined part", "2"],
    ["Arms", "build", "Two printed arm bodies of my own around the SO-101's servos and joint layout", "4"],
    ["Motors and joints", "build", "A brushless motor on the bench, then a complete joint", "1, V2"],
    ["Motor control electronics", "build", "My own control code, then my own controller board", "1, 3"],
    ["Power and E-stop", "build", "24 V system, fuses and E-stop. The battery pack is bought: a homemade lithium pack is a fire risk", "2"],
    ["Machine control (PLC)", "build", "Ladder logic that runs motor power and watches for faults", "2"],
  ]],
  ["Signals and sensing", [
    ["Communication", "use", "CAN, I2C, SPI and Ethernet, checked on the oscilloscope", "1 to 3"],
    ["Firmware", "build", "C and C++ on STM32 chips, with timeouts and tests", "1 to 3"],
    ["Touch and force", "build", "Printed fingertips that feel contact and slipping, then a force finger", "3, V2"],
    ["LiDAR and cameras", "use", "A 2D laser scanner in the open gap of the body, and three cameras", "2, 4"],
  ]],
  ["Robot software", [
    ["ROS 2", "use", "My own nodes on top, with every drive logged and replayable", "2"],
    ["Mapping and navigation", "use", "slam_toolbox and Nav2 first, then my own filter and map", "2, V2"],
    ["Arm math", "build", "Forward and inverse kinematics, for both arms", "4"],
    ["Computer vision", "build", "Camera calibration and tag tracking, then two small models", "4, V2"],
  ]],
  ["Learning", [
    ["Robot data", "build", "Demonstrations, time-synced recording, automatic checks", "4"],
    ["Learning from demonstrations", "build", "My own small policy, then a fine-tuned π0.5", "1, 3, 4"],
    ["Reinforcement learning", "build", "PPO on the base, then learning from the robot's own runs", "2, 3, 6"],
    ["Training infrastructure", "build", "A JAX pipeline across several GPUs and TPUs, with job scheduling", "3 to 5"],
  ]],
];

export const swaps = [
  ["Motor control code", "SimpleFOC on ST's motor board", "My own control loops", "Holds speed within 5% under load"],
  ["Motor controller", "ST's motor board", "My own circuit board", "Passes the same checklist as ST's"],
  ["Machine control", "OpenPLC's simulator", "My own ladder program", "Trips on every fault, stays off until reset"],
  ["Touch sensor", "The open eFlesh design", "Printed fingertips and my own sensor board", "Detects slipping on new objects"],
  ["Training code", "openpi", "My own small JAX pipeline", "Resumes after a kill with matching loss"],
  ["Robot joint", "The bought actuator", "My motor, gearbox, sensor and board", "Same tests, both results written down"],
];

export const openQuestions = [
  ["Will the Pi's CAN board run at 1 Mbps?", "Its page lists the Pi 5 but not a top speed. Test it with one actuator before building around it."],
  ["Will the LiDAR driver build on ROS 2 Lyrical?", "The maker's driver lists this LiDAR but not this ROS version. Build it from source on the bench first."],
  ["Does OpenPLC run on the Arduino Opta without a paid license?", "Its code suggests so. Confirm it in the editor before buying the Opta."],
  ["Can the wheel actuators carry the robot?", "Each wheel hangs directly on its actuator, and I haven't found a side-load limit from the maker. Ask before buying the second and third."],
  ["How strong are the printed arms?", "The lifting numbers come from the servos' rated torque. Print one arm, weigh it, and test it before trusting them."],
];

// Newest first within each project.
export const findings = [
  { id: "floor-reach", project: "Mobile robot", date: "2026-12-30", title: "The first design stopped 10 cm above the floor",
    before: "The robot was designed to pick tools off a 30 cm bench, with its shoulders level with the bench top.",
    found: "Its job is now picking up trash from the floor. By calculation, the fingertips of the first design stop about 10 cm above it.",
    after: "The shoulders now lean 45° forward and the head camera points further down. By calculation, the hands reach the floor from 3 to 23 cm past the bumper. Nothing had been printed yet, so the change cost drawing time only." },
  { id: "mount-strength", project: "Mobile robot", date: "2026-12-30", title: "The shoulder mount would have broken",
    before: "A hand calculation said the new leaning mount was strong enough.",
    found: "A stress simulation showed it breaking at 12% of the test load, because its wall had thin spots. The body under it was too weak as well.",
    after: "Both were redesigned. In the simulation they now hold about twice the test load. That is an estimate for a typical print, so I'll pull-test a real one before trusting it." },
  { id: "design-check", project: "Mobile robot", date: "2026-12-30", title: "The finished drawing still had parts that didn't fit",
    before: "The 3D design looked right, so the sizes were probably right.",
    found: "Checking it against the makers' drawings and pages showed otherwise. Each wheel motor cut 3 mm into its bracket, the battery was 7 mm taller than its door, and the new elbow jammed when folded past about 40°.",
    after: "All fixed in the CAD before printing anything. The elbow now folds to 60°, less than the original arm's 97°, so that limit goes into the software." },
  { id: "tipping", project: "Mobile robot", date: "2026-12-30", title: "With both arms out, a gentle ramp could tip it",
    before: "The battery sits low, so the robot should be steady in any pose.",
    found: "By calculation, reaching forward with both arms and 300 g in each hand, it could tip on a 7° slope. With the arms folded, that rises to 20°.",
    after: "It drives only with its arms folded. That becomes a rule in the software." },
  { id: "estop-arms", project: "Mobile robot", date: "2026-12-30", title: "The E-stop left the arms running",
    before: "The red button cuts motor power, so everything stops.",
    found: "In the first wiring plan it cut only the wheels. The arms had their own supply and would have kept moving.",
    after: "Both arm supplies now sit after the same relay. The catch is that the arms drop when the button is pressed." },
  { id: "lidar-blind", project: "Mobile robot", date: "2026-12-30", title: "The LiDAR couldn't see the bench",
    before: "The LiDAR finds everything the robot could hit.",
    found: "It scans one flat slice, 158 mm above the floor. The bench top is at 300 mm, so the scan passes underneath and sees only the legs.",
    after: "The body gets a second bumper at bench height, and the area under the bench was to be marked on the map as somewhere not to drive. The bench is gone from the job now, but the same blind spot covers trash lying on the floor, so the cameras have to find it." },
  { id: "hours", project: "Mobile robot", date: "2026-12-29", title: "The first plan needed 930 hours, and the year has 612",
    before: "One year of work, with every custom part included.",
    found: "Adding up my estimate for each task came to about 930 hours. At 12 hours a week, 51 weeks gives 612.",
    after: "Split into two versions. Version 1 is a complete robot. The extra builds moved to a second version in 2028, and nothing was deleted. Adding the second arm later moved the end of version 1 from December to January 2028, and spreading out the parts moved it to March." },
  { id: "bench-height", project: "Mobile robot", date: "2026-12-29", title: "The arm can't reach a normal table",
    before: "Pick tools off a desk, as the fixed arm does.",
    found: "The arm sits on a small, low base. A normal table top is out of its reach.",
    after: "The job now uses a bench about 30 cm high, and the shoulders were later placed level with it. The job has since moved to the floor, so the shoulders now lean forward." },
  { id: "leader-elbow", project: "Mobile robot", date: "2026-12-30", title: "Same joints, different zero",
    before: "The new arms keep the SO-101's joints and lengths, so my leader arm can drive them without changes.",
    found: "LeRobot puts zero at the middle of the range you sweep. The new elbow bends less than the leader's, so the two middles are 18.5° apart.",
    after: "The leader keeps its design. When I calibrate, I'll match its saved range to the new arm's. This comes from the code and the design, and hasn't been tried on the arms." },
  { id: "battery-voltage", project: "Mobile robot", date: "2026-12-29", title: "A 24 V battery isn't always 24 V",
    before: "Run everything from the 24 V pack.",
    found: "A full LiFePO4 pack reaches about 29 V. ST's motor board is listed at 25 V maximum, and the PLC at 27.6 V.",
    after: "ST's board only ever runs on the bench supply, the PLC gets its own 12 V converter, and my own motor board will be designed for at least 40 V." },
  { id: "sensor-voltage", project: "Mobile robot", date: "2026-12-29", title: "The sensor connector supplies 5 V, not 3.3 V",
    before: "Plug the position sensor straight into the motor board and run it at 3.3 V.",
    found: "The board's sensor connector carries 5 V. The sensor accepts either, but its signals should match the chip's 3.3 V.",
    after: "The sensor will be powered from 3.3 V. Finding a safe place to take that from the board is on the list before first power-up." },
  { id: "serving", project: "Mobile robot", date: "2026-12-29", title: "The new model won't run on my laptop",
    before: "Run the fine-tuned π0.5 on the Mac, as the arm project did.",
    found: "The arm used LeRobot's version of the model. The openpi code is only tested on Ubuntu and needs an NVIDIA GPU.",
    after: "The policy will be served from a rented GPU, and the delay from camera to action becomes a pass test." },
  { id: "accuracy", project: "Mobile robot", date: "2026-12-29", title: "One centimetre was too much to ask of hobby servos",
    before: "The arm hits a point the camera picked within 1 cm.",
    found: "That is tighter than this arm's servos can be expected to repeat.",
    after: "Within 2 cm, 8 times out of 10." },
  { id: "startup-theory", project: "Robot arm", date: "2026-12-05", title: "One of my own fixes was for a bug that wasn't there",
    before: "The wrist moved by itself at startup, so I changed the order in which the software switches the motors on.",
    found: "Checking against LeRobot's current code before sending the fix, I saw that my explanation didn't hold up. The shutdown bug I fixed at the same time was real, and LeRobot has since fixed it the same way.",
    after: "I corrected the public report and didn't send the pull request. The cause of the wrist movement is still unknown." },
  { id: "camera-drops", project: "Robot arm", date: "2026-11-11", title: "The camera fault followed the camera, not the socket",
    before: "Two cameras on one USB hub, so I blamed bandwidth.",
    found: "The system log showed the wrist camera physically disconnecting 193 times in one evening. Swapping hub sockets moved nothing: the drops stayed with that camera.",
    after: "Replacing the camera and cable together fixed it. The same 10-minute soak test then ran clean." },
  { id: "coverage", project: "Robot arm", date: "2026-11-10", title: "The model failed where it had no examples",
    before: "50 demonstrations looked like enough for a first model.",
    found: "It never solved the right side of the table. Only 8% of the demonstrations had tools there.",
    after: "103 new demonstrations raised that to 40%. The right side went from no tools to the best zone, 14 of 20." },
  { id: "calibration", project: "Robot arm", date: "2026-11-08", title: "Zero is the middle of the sweep",
    before: "Both arms calibrated the same way, yet 7° apart at the base.",
    found: "LeRobot's source showed that a joint's zero isn't the pose you start from. It is the middle of the range you sweep.",
    after: "Matching the two ranges brought the arms to under 0.5° apart." },
];

export const arm = {
  // Tools put away in each test layout, out of 4, in order. Each group adds up to its total in zones.
  layouts: [
    ["Left and front", [2, 4, 2, 1, 1]],
    ["Right of the box", [2, 3, 1, 4, 4]],
    ["Far left", [2, 2, 2, 2]],
    ["Mixed and hard", [1, 1, 2, 2, 1, 3]],
  ],
  zones: [
    ["Right of the box", 14, 20, "Where the first model solved nothing"],
    ["Left and front", 10, 20, ""],
    ["Far left", 8, 16, ""],
    ["Mixed and hard", 10, 24, ""],
  ],
  facts: [
    ["32", "faults traced and logged"],
    ["153", "demonstrations recorded"],
    ["Under 0.5°", "between the two arms after calibration"],
    ["42 of 80", "tools put away on a fixed 20-layout test"],
  ],
};
