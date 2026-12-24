# Highwater 1.4 art direction

## Working at player scale

I used the installed Steam CL 523335 build as the visual reference. I compared the build-menu views for the Constructor, Assembler, Smelter, Foundry, Manufacturer, Packager, Blender, Refinery, Miner, Coal Generator, Power Storage and Quantum Encoder. Each Highwater surface, marking, model and moving part comes from the procedural sources in Tools/Art. The game files and reference artwork are excluded from the release.

| Reference observation | Highwater treatment |
| --- | --- |
| A conveyor enters a dark tunnel at the working face of the Smelter. The rollers and liner are visible in front of the dark interior. | A folded rim, guide rails, five steel rollers, rubber strips and inset lamps surround each opening. The return edges and top rail meet the side skins. The belt connects on the foundation boundary 1 m above the floor. |
| Multiple inputs on the Assembler sit under one structural beam. A clear walkway separates the operator from the machine. | The Mechanical Assembler and the Assembly Gantry share a continuous header across four openings. The fixtures, servo arm and raised edge rails sit above this line. |
| The Packager and Blender use round pipe connections that look distinct from conveyor openings. | Pipe sockets use a recessed circular bore 1.8 m above the floor with machined shoulders, gaskets and fasteners. The Industrial Mixer takes two belts and three pipes across a single intake. |
| The Foundry and Refinery have a clear thermal core and service equipment. | The Smelting Furnace keeps its round hot chamber, dual exhausts, impeller, removable band, heat shields, inspection cover and orange sight slots. The Induction Furnace has a hoist, distributor and upper service deck. |
| Tall machinery reads first through its silhouette. Small hardware becomes legible at hand height. | The Ore Crusher uses a rising enclosed feed, a grated work zone between the shafts and a separate discharge drive. The mill, press and separator have differently proportioned frames around their working parts. Status rings, gauges and replaceable panels sit along the service edge. |

## Detail budgets

These are selected local static mesh triangle counts, in descending detail order. Separate meshes, including those using vertex animation textures, are individual components. They do not establish whole-building totals.

| Base-game reference component | Triangles at successive levels |
| --- | --- |
| Constructor animated mesh | 15,174 / 7,586 / 3,794 |
| Assembler animated mesh | 14,292 / 7,145 / 3,572 / 1,429 |
| Smelter animated mesh | 9,418 / 2,355 / 942 |
| Foundry animated mesh | 10,422 / 5,211 / 1,303 |
| Packager body | 25,091 / 12,797 / 6,273 / 3,414 |
| Blender body | 48,034 / 24,017 / 12,009 / 2,402 |
| Blender animated mesh | 31,024 / 3,878 / 776 |
| Manufacturer body | 55,245 / 13,811 / 13,707 / 2,600 / 32 |
| Refinery body | 55,180 / 27,589 / 13,794 / 6,898 / 28 |
| Water Extractor body | 27,003 / 12,938 / 6,000 / 2,401 / 56 |

Highwater’s complete machines, including their moving parts, span 14,498 to 67,188 triangles at full detail. The Smelting Furnace uses 28,156 and the Ore Crusher uses 36,600. The reference images helped establish composition. The counts helped decide where real profiles, handrails, hoses and recessed details would be useful.

The Unreal commandlet builds lower detail versions for meshes with 360 triangles or more. Targets are 54% and 24%, plus 8% for meshes over 5,000 triangles. See Epic’s [StaticMeshEditorSubsystem](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/StaticMeshEditorSubsystem?application_version=5.6) and [StaticMeshReductionSettings](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/StaticMeshReductionSettings?application_version=5.6). Unreal logged differences between some reduced render bounds and the source bounds. The offline clearance check covers the full-detail positions. Distance transitions still need a visual check in game.

## Timing the machines

The shipping game separates [animation cycles and recipe duration](https://raw.githubusercontent.com/satisfactorymodding/SatisfactoryModLoader/master/Source/FactoryGame/Public/Buildables/Animation/FGFAnimInstanceFactory.h). Its [vertex animation component](https://raw.githubusercontent.com/satisfactorymodding/SatisfactoryModLoader/master/Source/FactoryGame/Public/FGVertexAnimatedMeshComponent.h) defines start, production, wind-down and idle states with timed effects, variations and clock settings. Coffee Stain also discusses its [production tools](https://www.youtube.com/watch?v=o6ao9-UIZIQ&t=873s).

I measured selected timing metadata in the installed CL 523335 game. A notification can trigger an effect. It does not necessarily indicate one mechanical stroke. The figures below are examples of individual clips, rounded to milliseconds.

| Machine | Selected timing | Application in Highwater |
| --- | --- | --- |
| Smelter and Foundry | 1.267 s start, 2.533 s loop, 1.033 s stop | A 1.31 s rise and 1.09 s fall for the Smelting Furnace. The register pulses three times in 7.65 s. The two flue dampers open in sequence. |
| Constructor | 3.967 s loop with 5 notifications | The Machining Center clamps, spins up, cuts, retracts to clear chips and completes a finishing pass. The second cut has different timing and depth. |
| Assembler | 11.967 s loop with 21 notifications | A 12 s gantry sequence includes lowering, closing, lifting, loaded travel, release and return. The jaws follow their own hinges. |
| Manufacturer | 46.2 s loop with 57 notifications | The Continuous Caster advances through twelve moulds over 57.6 s. The pour stops before the carousel moves. |
| Refinery | 3.467 s and 9.6 s alternatives | The Distillation Column uses three separate float patterns with superimposed slower changes. |
| Blender and Water Extractor | 10.2 s Blender loop, 10 s extractor start and 20 s rundown | The Industrial Mixer has opposing shafts on a 10.2 s cycle. The Ore Washer takes 8.2 s to get moving and 14.1 s to coast down. |

### Production motion

Each machine samples the active recipe and production progress. The strip, dies, chucks, feeders and workpieces take their positions from that fraction of a batch. When production stops these parts hold their place. The carousel and the casting wheel advance one station per batch. Auxiliary drives have independent acceleration and braking curves, so an unloaded shaft can coast while the job waits for power.

A visible workpiece can represent a family of products or several inventory units. For example, the Machining Center feeds a round blank under the quill, clamps it, cuts the bore and pushes the finished gear towards the discharge cover. The Assembly Gantry moves a different load when it makes a frame. The Continuous Caster shows several consecutive batches at once, with the hottest metal nearest the pour. Several recipes share the same material and motion.

The three transfer arms use independent shoulder and elbow timing. Both displacements carry through to the wrist, and each finger follows the tilt of the wrist. The rolling mill matches surface travel to the moving sheet. The induction furnace's skip pays out line over a matching sheave. The kiln and its pinion share the same inclined axis with a 28 to 7 tooth ratio. A short rebound after load changes is limited to parts that can move in their guides.

The game and viewer read the same sampled curves. Samples use centimetres with 1/32 cm position steps, signed unit quaternions and independent scale and heat channels. Both players interpolate between samples and correct quaternion sign at clip boundaries. The mechanisms can run at render cadence close to the player. The game reduces updates at distance. The offline viewer has no fixed 30 fps ceiling.

### Inventory and transport

The rods, castings, gauges and field hardware use 80 separate meshes. Their long dimensions range from 68 to 101 cm. Limit the horizontal bounding circle of each piece to a 54 cm radius. At the 120 cm straight belt spacing in CL523335 this leaves 12 cm between worst-case silhouettes. Check the actual set of vertices, since a limit on one dimension misses diagonals. The vertical limit is 94 cm. Reference panels in Highwater Parts.html show the stock Iron Plate mesh beside four Highwater meshes at original scale.

Silhouettes distinguish a cable hoist from the powered winch. A stripped-back hub exposes the gear bore. A cutaway outer race exposes the rolling elements. Each progressive heat exchanger gains headers and coolant connections. Winding layers, switch covers and gauge faces share the machinery materials and the same directional wear. At distance the underlying meshes use fractional reduction levels. A crowded late-game save has not been profiled.

### Access and scale

The Constructor reference has two walkway points near the top of its ladder. The game's straight walkway reaches 2 m from its centre to each socket. The Highwater gallery sits at 4 m and presents a 4 m opening on the gauge side. Fourteen machines have a gallery and seven also have an upper landing. The small ground-operated machines have no elevated walkway point. A 2.09 m guard stops forward movement behind each lower ladder on a double deck. On the kiln and induction furnace the lower ladder moved across the walkway opening to avoid the upper trigger. Rungs are spaced approximately 31 cm apart, grab handles return outside the climb lane and handrails rise 1.05 m. A separate collider under the sill carries the last 16 cm to the edge.

The access plan supplies the visible steelwork, native climb triggers, collision boxes, buildable attachment points, field guide and inspection camera. One large collision box used to prevent anyone reaching the decks. The current version separates the machine core, platforms, railings and supports. Normal placement clearance still reserves the footprint.

The inspector, production log and captions have separate faces. Their segment strips report batch progress, sample duration and elapsed message time respectively. The five lights on the production log are persistent trial certificates. Reading the board never requires moving the mouse or accepting a prompt.

## Verification boundaries

The offline viewer has 100 selections and independent lighting. The 19 machines have 237 animated components. The clearance check sampled 161,402 visible poses, 71,508,794 vertex positions, 112 access volumes and 50,723 linkage constraints. It checks loop seams, body envelopes, standing space, selected contacts, timing and gear clearance. The largest measured linkage discrepancy was about 1.3 mm. These tests do not exhaust every possible self-intersection.

The automated sweeps use the actual Pioneer capsule, 40 cm in radius and 96 cm in half-height. The test sweeps it along each climb, across the dismount and along the deck. Floor traces check for support. The build gun tests spawn temporary straight Walkway and Catwalk holograms at each of the 14 service decks and compare the snapped transform with the expected centre. See native-test.json for the recorded results. An additional rendered test drives a local Pioneer forward onto 21 ladders and across 14 built straight walkways. The Catwalk check uses the placement hologram only. See traversal.json for individual results. A separate rendered run used a fixed camera for each manufacturer. Highwater Production.mp4 shows 17 cycles with the batch quantities printed under each shot. Large saves and prolonged play remain untested.
