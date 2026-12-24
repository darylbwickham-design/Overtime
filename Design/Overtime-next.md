# Overtime | After dev.5

## What the audit found

The catalogue proof reaches phases 1–5 in tiers 2, 4, 6, 8 and 9. It assumes access to resources, a powered workbench route and the listed mandatory studies. It cannot prove a comfortable start, sustainable throughput, correct live inventory routing or save compatibility. The audit uses the dev.5 source catalogue and staged compact artwork, not a fresh playthrough.

| From empty inventory, using starting recipes | Batches if made manually | Siderite | Chalcopyrite | Chalk |
|---|---:|---:|---:|---:|
| Six tutorial deliveries |233|148|36|30|
| One of each of the first five production machines |99|96|0|0|
| One Miner Mk.1 including Portable Miner |35|24|0|24|
| Logistics delivery |129|116|24|0|

These are recipe cycles, not clicks or compulsory manual work. No starting inventory, exploration loot, belts, poles, power setup or construction tools included. Skipping onboarding removes the tutorial bill. The five-machine bill alone includes 32 iron smelts and 24 crushing batches. A Rolling Mill needs cut plate made on a Rolling Mill. A Machining Center needs spindles it can machine itself.

Of 769 entries, 24 are routing jobs. 252 of 745 production recipes have multiple products. None of the 11 tier-zero custom recipes has two outputs. Through tier one, 15 of 54 do. Counting products overstates the variety because a returned tool or seed is not a new material.

| Current line at 100% | Problem | First change to test |
|---|---|---|
| Crusher 60 crushed/min, furnace consumes 45, produces 30 billets, mill consumes 30 for 20 sheet | One furnace and mill already match. One crusher supplies four furnaces per three crushers. | Keep this. Give the player a reason to discover the 3:4:4 expansion. |
| Classification 60 siderite to 70 crushed and 20 gangue | One Mk.1 belt limits utilisation to 86%. | Aim at 60 crushed plus 15 graded stone, with value in the stone. |
| Drawing 72 wire/min and fastener cutting 120 rivets/min | Mk.1 carries 60. Both have a single product slot for that part. | Keep as scale upgrades after adequate belts or clearly show 83% and 50% starter settings. |
| Coarse copper 60 chalcopyrite and 15 charcoal to 20 copper and 30 slag | Basic crushing then smelting gives 60 copper per 60 ore with sufficient furnaces. The alternate gives up two thirds of the metal. | Replace with a recovery route. Compare output per ore, machine and MW. |
| 60 calaverite to 24 gold concentrate, 30 aggregate and 6 heavy sand per minute | Four concentrate buys a rail study. No repeating concentrate consumer in the catalogue. | Remove that rail cost. Give it a contact plating job at discovery. |
| Tin from heavy sand gives 7.5 tin/30 sand. Screening via Tin Sand and Cassiterite Reduction gives 15 tin and 15 grit/30 sand. | Several competing front ends while tin demand is narrow. | Keep separation and direct reduction. Fold the weaker route into starter recovery. Keep dedicated cassiterite for scaling. |

Heavy sand, mineral filler, tree seed, fibre seed, ash, cloth scrap and dirty lubricating oil have a gap before a downstream production recipe in the scanned routes. Some have one-off uses. Check actual unlock prerequisites even within a tier. Filtering, dumping and storage do not count as a productive consumer.

## First ten minutes | Field Workshop

Three **Portable Drive Units** come from the landing pod on both onboarding paths. Each is a removable motor, reduction gearbox and keyed coupling in a worn orange steel case. The Build Gun shows available drives. Assigning a drive is the entire starter build cost. No manufactured parts required.

**Softlock protection applies to every drive, including later crafted units.** Store ownership in the world save. Show a physical drive on its stand, but never spawn a loose inventory item. No trash, AWESOME Sink, death crate, transfer, recipe consumption or disposal path. Later crafting permanently adds one drive to the world pool per completed order. Never refund its ingredients on recall.

Grant the three starter IDs once per world, including migrated worlds. The server reserves one free ID per stand on placement and releases it on cancellation or dismantling. Blueprint placement must reserve one per copy. A missing HUB, full inventory, death or disconnected host player must never strand a drive. Provide free recall from the Build Gun as well as the HUB. Show the named stand and location. Require confirmation to stop an active job. Preserve completed output and unused materials, cancel unfinished work exactly once and disable the old stand before releasing its drive.

On save load reconcile IDs against placed stands after world state is available. Recover missing assignments without counting unloaded stands as destroyed. Reject stale ownership when a recalled stand streams back in. Acceptance test: with no HUB, no power, a full inventory and all drives assigned, recover and reassign a drive. Repeat after save/load, death, simultaneous multiplayer placement and dismantling. Free plus reserved plus installed must equal three plus legitimate crafted drives.

| Stand | Jobs | What players see |
|---|---|---|
| Sample Crusher | Three starter minerals and core samples | Hinged hopper, short jaw stroke, fragments fall into a drawer. |
| Crucible Furnace | Iron billet and blister copper | Lid latches, coil heats, crucible tilts into an ingot mould. |
| Workshop Press | Sheet, plate, channel, round bar, gears, spindles, wire, cable, rivets, copper rod, flywheel and chalk concrete | Quick-change rolls, shear, forming die or wire mandrel. Concrete uses a separate removable mixing bowl. |

No power sockets or belt ports. The closed drive case provides starter power. Put feed in by hand, select a batch order and leave. No holding a button, fuel chores or timers that demand a click. The internal order queue uses the same material yields, retains leftovers and stops safely when full. Show inputs, output, surplus and remaining time. Allow partial collection. Never pull from other storage. Limit each load to a small tote of materials. Keep manual crafting for one-offs.

**First order** Motorise the line. Load 48 siderite. Twelve 4-unit crushes give 48 crushed. Fifteen furnace batches consume 45 and give 30 billets. Transfer the billets to the press. Five sheet batches, five plate batches, ten rod batches and two channel batches give 15 cut plate, 10 round bars and 2 channels. Build the crusher, furnace and mill. Left over are 3 crushed, 1 billet and 1 plate. No direct kit conversion or free products. At 8 seconds per crusher and furnace batch and 6 per press job, a sequential run takes 348 seconds. Overlap by collecting partial loads. Fourteen plates are reserved for construction. The first spare plate can start a belt. Follow with the Machining Center and basic power connections as a separate order.

Use three physical transfers as the target for that order including the initial load. Test a queue small enough for early inventories. The press takes a whole production order from loose billet stock, so the player need not repeatedly unload sheet, reload it and change dies. Powered lines win on continuous production and logistics. Later, alien research can reproduce the drive from 1 Servo Board, 2 Bearing Sets and 1 SAM Fluctuator. Gate the copy recipe behind alien research and access to all three parts. Use recovered drives for a remote maintenance bench, never require sacrificing the starter set.

## Joining industries | proposals for testing, not live recipes

Rates below are game units per minute at 100%. Give each new output an accepting recipe, available machine and a repeat order at the same unlock. Retain a slower single-product path for uneven demand. Do not force an assembly line to consume a fixed ratio of two unrelated goods forever.

### 1. Earthworks and iron, Logistics

Replace generic gangue on the dry route with graded stone only where the ore actually has a stony host. 60 siderite → 60 crushed siderite + 15 screened stone. Pair it with 15 ground chalk + 15 stone → 15 chalk concrete per minute in the Mechanical Assembler. Current chalk-only mix makes 10 concrete from 15 ground chalk. The upgrade saves a third of the chalk per concrete. Each 60 ore now supports a construction line alongside iron. Unlock the aggregate mix with the separator. Replace overlapping grades of ordinary aggregate with a single specification where interchangeable. A later wet classifier can divert 15 stone to 12 aggregate + 3 heavy sand once tin recovery is available. Keep the ordinary mix available.

### 2. Copper, tin and electrical parts, early metallurgy

Move useful tin recovery forward alongside its first consumer. Require Logistics and Base Building so Wire Mesh and Loom Assembly are already available. Use two dry classifiers at 15 stone/min each to supply the 6 heavy sand/min below. 6 heavy sand → 3 cassiterite + 3 grit. 3 cassiterite → 3 tin. 3 tin + 1 copper rod → 4 solder coils. 4 solder coils + 12 insulated cable → 32 terminated leads. Feed the existing loom line at 80% with 32 leads and 10.67 gauze for 10.67 looms. 3 grit + 4.5 chalk → 6 flux via the existing granulation ratio. Provide crimped terminals and dedicated tin ore as independent fallbacks. Preserve the existing Lead identifier for insulated wire. Use a distinct metal identifier.

Change coarse copper smelting to produce useful copper plus copper-bearing slag. Prototype 60 chalcopyrite + 10 charcoal → 45 blister copper + 15 copper slag. Grind 15 slag → 9 copper concentrate + 6 graded stone. Smelt 9 concentrate → 9 blister copper. This still yields just 54 copper. Test it as a lower-footprint option only if power and construction justify it, otherwise drop it. At Copper Electrorefining, return anode slimes to precious metal recovery rather than a second generic sludge stream.

### 3. Lead, zinc and silver, foundry tier

Add galena and sphalerite to a shared mining district. Use a mixed concentrate where the minerals occur together. Example game balance per minute, 30 mixed ore → 15 galena concentrate + 10 zinc concentrate + 5 stone. Split at the three-output separator. Give independent smaller deposits to players scaling one metal. Introduce both consumers in the same milestone.

- 15 galena concentrate → 12 lead ingots + 3 silver-bearing residue. Roll 12 lead into 6 shielding sheets. Use them immediately in industrial counterweights and later in shielded instruments. 3 residue → 1 silver. Use silver in relay contacts immediately, then mirror coatings after Vacuum Deposition. Keep a copper contact recipe.
- 10 zinc concentrate → 8 zinc. 2 zinc + 6 copper → 8 brass for pipe fittings. Route spare zinc to galvanised steel supports for conveyor poles. Return brass turnings to the alloy furnace separately from bronze swarf.
- Do not demand silver mirrors, nuclear parts or other late products to clear a tier-three belt. If the counterweights and relay line cannot absorb both streams, place silver recovery behind a later optional beneficiation recipe and leave the early blend clean.

### 4. Speciality metals and late research

| Research | Existing stream revisited | New recurring outlet |
|---|---|---|
| Rail and heavy forgings | Replace four gold concentrate with a machined axle sample. | Nickel from laterite and chromium from chromite feed bearing steel and corrosion-resistant pump parts. |
| Copper Electrorefining | Anode slimes and calaverite concentrate share one precious-metal finishing line. | Gold contact pads, silver relay contacts and instrument connectors. Give calaverite a basic contacts recipe at its first unlock. |
| Emission Spectroscopy and Optical Inspection | Revisit heavy sand and iron concentrate. | Optional scheelite separation for tungsten tooling. Unlock worn insert reclaim with the first tool, then upgrade through Diamond Tooling. |
| Alloy Sampling and Certified Alloys | Identify alloyed turnings. | Return segregated nickel and chromium scrap to certified batches. Avoid an assay token on every ordinary ingot. |
| Vacuum Deposition and Getter Recycling | Silver from lead production, spent coating fixtures. | Optical mirrors and thin films with a reclaim loop. Keep basic optical blanks available before coating research. |
| Nuclear Power | Existing Uraninite and lead shielding. | Replace the generic gangue reward with a distinct contained residue handled by a same-tier in-game waste service. Keep this stream separate from construction aggregate. No mandatory nuclear route for lead. |
| Quantum Encoding and alien studies | Retired drives and recovered electronics. | Rebuild field equipment and portable workshops. Preserve the value of copper, solder and precision parts. |

Defer extra metals until they have at least two continuing uses. Keep aluminium and iron as high-volume structural metals. Balance these proposals against actual recipes, map access, sink capacity, power and research prerequisites before changing nodes.

## Art direction and release gates

522 compact source icons compared in 135,981 pairs at 24 px over grey using RGB pixel distance. The nearest pairs are review candidates, not proof of identical art. The contact sheet shows the closest twelve pairs at 64 px.

- Replace small text and colour-only cues. Oxygen gets twin tall cylinders and a guarded valve. Nitrogen gets a short vacuum flask with a carry hoop. Keep their pipe status clear. No imaginary packaged inventory versions.
- Waste water gets a translucent sample bottle, oily water a visible floating layer, filter cake a cracked press slab. Use a spent mesh cartridge for spent filter media and a lined sack for fresh carbon. The shaft needs a visible bearing flange and the broach needs staggered cutting teeth.
- For each new solid, model how it travels. Show punched discs with a sheared edge, curled swarf in a stillage, dull blue-grey lead pigs with recessed lifting grooves, zinc in strapped slabs and silver contacts on carrier tape. Fit bands to surfaces, put seams on the reverse, inspect UV orientation and check silhouettes at 24/48/64 px. Keep existing raw and crushed ore art. Reuse trim sheets and bake detail from HD originals.
- First prototype the 48-ore order. Time a fresh start and a skipped tutorial. Validate offline saves, multiplayer, recall and a full output bin. Then add the earthworks and solder loops. Run every new branch with its main demand stopped, its secondary demand stopped and both operating for 30 minutes. Confirm belt and pipe markers, physical discharge, construction costs, power and alternate routes. Only then expand the map and late research.

