# Overtime 8.0.0-dev.6

Development build for Steam on Windows. Final checks are pending. Recipe paths and existing saves may break.

## A workshop before the grid

The Sample Crusher, Crucible Furnace and Workshop Press have hand-loaded trays. Each starts with a selected recipe and initialised input and output slots. Load a tray and leave the stand working while you explore. It needs no belts, grid connection or fuel.

For your first three factory machines, crush 48 Siderite. Smelt 45 Crushed Siderite into 30 Iron Billets. Load 29 billets into the press and choose the first Workshop Order. The nominal processing time across three loads is 5 minutes 48 seconds. The order covers the Ore Crusher, Smelting Furnace and Rolling Mill, with 3 Crushed Siderite, 1 Iron Billet and 1 Cut Plate left over. The second order turns 35 billets into parts for the Machining Center and Mechanical Assembler.

The world starts with five shared drives. Each placed stand occupies one until dismantled. The Build Gun blocks another stand once all drives are in use. Drives are world assignments and never enter inventories, death crates or the AWESOME Sink. Dismantling a stand releases its drive. Three late HUB milestones each add a permanent drive for one Servo Board, two Bearing Sets and a SAM Fluctuator. The first adds field recipes for service kits, survey tools, grinding wheels and gauze.

| Keys | Action |
| --- | --- |
| F6 | Open the drive panel or cycle between stands, including while the Build Gun is equipped |
| Ctrl+F6 | Pause or resume the selected stand while keeping its drive |
| Shift+F6 | Set 1, 5 or 10 batches or repeat while stocked. This leaves list mode |
| Ctrl+Shift+F6 | Load a shopping list order on the selected empty stand |
| Alt+F6 | Close the panel |
| Ctrl+F9 | Aim at a configured Overtime factory machine and cycle through applicable belt limits and full speed |

### Building from the shopping list

Pin the buildings you want. Open F6 and load the list on each relevant empty stand. Each takes a snapshot of the supported costs, subtracts items you carry and groups complete starter sets. Each stand takes only the jobs it can make. A long order waits for you to clear both trays before changing recipes. Collect surplus yourself. Nothing is pulled remotely or deducted from the list. Changing the pinned list later leaves queued batches alone.

The belt preset limits the largest single solid input or output. It ignores pipes. A 72/min wire line runs at 83.33% for a 60/min belt. A 120/min fastener line runs at 50%. Pick the limit again after changing recipes. This is a manual setting and does not sense connected belts.

## Sulphide Metallurgy

The Tier 5 HUB order takes 12 Heavy Sand, 4 Core Samples and 8 Gauze. Choose your feedstock.

- **Existing factory** — wash 8 Heavy Sand with 6 Water for 4 Vein Concentrate and 4 Grit.
- **Remote mine** — use a Mine Head on a quartzite seam. Each batch takes one Grinding Wheel and 4 Emulsion and extracts 34 Quartzite and 8 Vein Concentrate. Existing map nodes remain.

One separator at full speed takes 40 concentrate per minute. It feeds 15 Argentiferous Galena and 20 Sphalerite per minute to two furnaces and leaves 5 Grit. Together the furnaces use 10 charcoal per minute and yield 10 Lead Pigs, 5 Fine Silver and 15 Zinc Slabs. These are gameplay yields.

| Metal | First uses | Later demand |
| --- | --- | --- |
| Lead | Counterweights for balanced hoists | Laminated shielding for relay panels |
| Zinc | Brass hex bar for valves and bearing shells | Galvanised rail panels |
| Silver | Electrical contacts | Silvered mirror blanks |

Lead Pigs and Insulated Leads are different items. The gold recovery option leaves the existing caterium route available. Bearing Inspection returns one matched set, three worn sets and three dirty oil per four sets and four oil. A matched pair speeds up railway axle assembly. The original bearing test remains available.

## Keeping the first factory useful

Dry Siderite Screening takes 60 Siderite per minute for 60 Crushed Siderite and 20 Screenings. Screenings can go into concrete immediately. Mineral separation leads into sand, tin, abrasive and optical supply. Other routes reclaim iron and copper, patch filter cloth, polish used oil, and turn early inputs into calibration supplies.

Rivet tooling now forms heads on stationary shanks. Placement outlines reserve room for a straight belt between aligned machines. The belt and pipe marker frames have separate machined fittings. Existing belt pins stay in place.

The inventory catalogue now uses photographic-style artwork for 532 parts. Conveyor stock has updated surface finishes, and 36 fluid and chemical containers have revised fittings.
