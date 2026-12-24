# Field Workshop in dev.9

The Sample Crusher takes 20 former Craft Bench recipes, the Crucible Furnace takes five and the Workshop Press takes 65. Nineteen of those recipes use matching field orders. The other 71 share their original recipes and unlocks with the industrial line. The Equipment Workshop and its Portable Miner stay available.

## First production line

1. Collect 20 Siderite for the HUB. Place the free, hand-fed stands from Field Workshop. Each uses one of eight shared drives. Dismantling a stand releases its drive.
2. Crush six Siderite for the first upgrade. Next, make four sheets and eight rivets. Copper orders open after that delivery. Four spindles and 12 wire unlock concrete production.
3. For the first industrial order, crush 48 more Siderite. Smelt 16 batches for 32 billets. Spend 29 on the first kit. Its 15 plates, 10 rods and two channels cover a Crusher, Furnace and Rolling Mill with one plate left. Another 54 ore yields 36 billets for the 35-billet second kit.

## Testing on a save

Check that the three stands are available on a fresh start and after skipping onboarding. Confirm the HUB and any existing standalone Craft Bench offer no production recipes. Check dismantling, drive return, existing order availability, copper and concrete unlocks, the first powered line and the Equipment Workshop. Use a copy of an existing save for migration tests.

## Recipe destinations

The table lists the source recipe and the grant that unlocks it. The field order can use the Overtime product name, such as Iron Billet for Iron Ingot. Regenerate with `node Tools/check-progression9.cjs --write-routes`.

| Recipe | ID | Unlock | Workshop |
|---|---|---|---|
| Aluminum Ingot | Recipe_IngotAluminum_C | Bauxite Refinement | Crucible Furnace |
| Caterium Ingot | Recipe_IngotCaterium_C | Petroleum Power 2 | Crucible Furnace |
| Copper Ingot | Recipe_IngotCopper_C | HUB Upgrade 2 | Crucible Furnace |
| Iron Ingot | Recipe_IngotIron_C | Starting Blueprints | Crucible Furnace |
| Steel Ingot | Recipe_IngotSteel_C | Basic Steel Production | Crucible Furnace |
| Biomass (Alien Protein) | Recipe_Biomass_AlienProtein_C | MAM — Bio-Organic Properties | Sample Crusher |
| Biomass (Leaves) | Recipe_Biomass_Leaves_C | HUB Upgrade 6 | Sample Crusher |
| Biomass (Mycelia) | Recipe_Biomass_Mycelia_C | MAM — Mycelia | Sample Crusher |
| Biomass (Wood) | Recipe_Biomass_Wood_C | HUB Upgrade 6 | Sample Crusher |
| Caterium Concentrate | GoldBreak | Field Research | Sample Crusher |
| Copper Powder | Recipe_CopperDust_C | Particle Enrichment | Sample Crusher |
| Crushed Chalcopyrite | CopperBreak | Starting Blueprints | Sample Crusher |
| Crushed Siderite | Crush | Starting Blueprints | Sample Crusher |
| Cut a Core Sample | CutCore | Starting Blueprints | Sample Crusher |
| Ground Chalk | Meal | Starting Blueprints | Sample Crusher |
| Hatcher Protein | Recipe_Protein_Crab_C | MAM — Hatcher Research | Sample Crusher |
| Hog Protein | Recipe_Protein_Hog_C | MAM — Hog Research | Sample Crusher |
| Quartz Crystal | Recipe_QuartzCrystal_C | Bauxite Refinement 2 | Sample Crusher |
| Quartz Sand | QuartzBreak | Field Research | Sample Crusher |
| Reanimated SAM | Recipe_IngotSAM_C | Matter Conversion | Sample Crusher |
| Refined Sulfur | SulfurBreak | Field Research | Sample Crusher |
| SAM Concentrate | VioletBreak | Field Research | Sample Crusher |
| Silica | Recipe_Silica_C | Bauxite Refinement 2 | Sample Crusher |
| Spitter Protein | Recipe_Protein_Spitter_C | MAM — Spitter Research | Sample Crusher |
| Stinger Protein | Recipe_Protein_Stinger_C | MAM — Stinger Research | Sample Crusher |
| AI Limiter | Recipe_AILimiter_C | Control System Development 2 | Workshop Press |
| Alclad Aluminum Sheet | Recipe_AluminumSheet_C | Bauxite Refinement | Workshop Press |
| Alien DNA Capsule | Recipe_AlienDNACapsule_C | MAM — Bio-Organic Properties | Workshop Press |
| Aluminum Casing | Recipe_AluminumCasing_C | Bauxite Refinement | Workshop Press |
| Bench casting of iron rods | DPBHandrod | Field Tools | Workshop Press |
| Bench drawing of copper wire | DPBHandwire | Field Tools | Workshop Press |
| Cable | Recipe_Cable_C | HUB Upgrade 2 | Workshop Press |
| Cable Drum | Drum | Logistics | Workshop Press |
| Chalk Concrete | Recipe_Concrete_C | HUB Upgrade 3 | Workshop Press |
| Check Valve | Checkvalve | Base Building | Workshop Press |
| Circuit Board | Recipe_CircuitBoard_C | Oil Processing | Workshop Press |
| Computer | Recipe_Computer_C | Industrial Manufacturing | Workshop Press |
| Copper Rod | WireRod | Starting Blueprints | Workshop Press |
| Copper Sheet | Recipe_CopperSheet_C | Part Assembly | Workshop Press |
| Crimped Leads | CableEnds | Base Building | Workshop Press |
| Crystal Oscillator | Recipe_CrystalOscillator_C | Bauxite Refinement 2 | Workshop Press |
| Electromagnetic Control Rod | Recipe_ElectromagneticControlRod_C | Nuclear Power | Workshop Press |
| Empty Canister | Recipe_FluidCanister_C | Fluid Packaging | Workshop Press |
| Empty Fluid Tank | Recipe_GasTank_C | Advanced Aluminum Production | Workshop Press |
| Encased Industrial Beam | Recipe_EncasedIndustrialBeam_C | Advanced Steel Production | Workshop Press |
| Encased Plutonium Cell | Recipe_PlutoniumCell_C | Particle Enrichment | Workshop Press |
| Fabric | Recipe_Fabric_C | MAM — Fabric | Workshop Press |
| Ficsite Trigon | Recipe_FicsiteMesh_C | Matter Conversion | Workshop Press |
| Flywheel | Flywheel | Starting Blueprints | Workshop Press |
| Gear | Gear | Starting Blueprints | Workshop Press |
| Hard Drive Analysis | Decodesurvey | Basic Steel Production | Workshop Press |
| Heat Sink | Recipe_HeatSink_C | Advanced Aluminum Production | Workshop Press |
| Heavy Modular Frame | Recipe_ModularFrameHeavy_C | Industrial Manufacturing | Workshop Press |
| High-Speed Connector | Recipe_HighSpeedConnector_C | Control System Development 2 | Workshop Press |
| Indexing Jig | IndexJig | Part Assembly | Workshop Press |
| Iron Channel | Channel | Starting Blueprints | Workshop Press |
| Iron Plate | Recipe_IronPlate_C | Starting Blueprints | Workshop Press |
| Iron Rod | Recipe_IronRod_C | Starting Blueprints | Workshop Press |
| Iron Tube | Tube | Base Building | Workshop Press |
| Lift Pump | Liftpump | Base Building | Workshop Press |
| Log a Drill Run | ReadCore | Core Library | Workshop Press |
| Loom Assembly | TieLoom | Base Building | Workshop Press |
| Machine Casing | Casing | Base Building | Workshop Press |
| Modular Frame | Recipe_ModularFrame_C | Part Assembly | Workshop Press |
| Motor | Recipe_Motor_C | Advanced Steel Production | Workshop Press |
| Mount a Polished Section | MountSection | Field Research | Workshop Press |
| Power Shard (1) | Recipe_PowerCrystalShard_1_C | MAM — Blue Power Slugs | Workshop Press |
| Power Shard (2) | Recipe_PowerCrystalShard_2_C | MAM — Yellow Power Slugs | Workshop Press |
| Power Shard (5) | Recipe_PowerCrystalShard_3_C | MAM — Purple Power Slugs | Workshop Press |
| Pressure Conversion Cube | Recipe_PressureConversionCube_C | Particle Enrichment | Workshop Press |
| Punch a Pattern Card | TracePattern | Recovered Drawings | Workshop Press |
| Quickwire | Recipe_Quickwire_C | Petroleum Power 2 | Workshop Press |
| Radio Control Unit | Recipe_RadioControlUnit_C | Control System Development | Workshop Press |
| Reinforced Iron Plate | Recipe_IronPlateReinforced_C | HUB Upgrade 3 | Workshop Press |
| Rivets | Rivets | Starting Blueprints | Workshop Press |
| Rolled Sheet | Sheet | Starting Blueprints | Workshop Press |
| Rotor | Recipe_Rotor_C | Part Assembly | Workshop Press |
| SAM Fluctuator | Recipe_SAMFluctuator_C | Matter Conversion | Workshop Press |
| Screws | Recipe_Screw_C | HUB Upgrade 3 | Workshop Press |
| Solid Biofuel | Recipe_Biofuel_C | Obstacle Clearing | Workshop Press |
| Spindle | Spindle | Starting Blueprints | Workshop Press |
| Spring | Spring | Base Building | Workshop Press |
| Stator | Recipe_Stator_C | Advanced Steel Production | Workshop Press |
| Steel Beam | Recipe_SteelBeam_C | Basic Steel Production | Workshop Press |
| Steel Pipe | Recipe_SteelPipe_C | Basic Steel Production | Workshop Press |
| Supercomputer | Recipe_ComputerSuper_C | Control System Development | Workshop Press |
| Support Frame | Trestle | Logistics | Workshop Press |
| Turbo Motor | Recipe_MotorTurbo_C | Leading-Edge Production | Workshop Press |
| Wire | Recipe_Wire_C | HUB Upgrade 2 | Workshop Press |
| Wire Mesh | Gauze | Base Building | Workshop Press |
