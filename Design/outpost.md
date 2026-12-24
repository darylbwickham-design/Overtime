# Outpost and Rift · Steam campaign preview

Start a fresh world with onboarding skipped. This build runs the campaign on the Steam host. See [Commissioning](Commissioning.md) for the orders, unlocks and production routes.

## Using the Outpost

Build the Outpost under **Production**. Allow about 45 m of clear, level space around the centre for the workshop yard, generator bays and four permanent concrete supports. Placement is permanent. Open the order log with **F8**.

Two 20 MW biomass burners flank the rear HUB stairs. Fuel and wire each separately. Copper service activates the first burner. Mineral preparation activates the second. Both are present in the isolated preview.

The circular court measures 32 m across. Three low wings project at 120° intervals. The operations cabin occupies one wing. The two side wings contain covered lift pits. Across the centre from the cabin, a short causeway leads to twelve workshop pads in two rows of six. Their lights show shared drive capacity, which starts at eight and increases to nine at Rift I, ten at Rift III and twelve at Outpost 12. Place a stand on a lit square facing the cross aisle, or use it away from the yard. Field Drills use the same drive pool. Place them on ore nodes and collect by hand. Powered Miners have belt outputs and use 5 MW instead of a drive.

| Where to go | What to do |
|---|---|
| Inside the wing marked HUB | Enter from the circular deck and approach the desk on your left. Press Use (E by default) to select and pay for Outpost milestones. Start with Tier 1 / Copper service. From Outpost 2, Shift + F8 cycles through industrial orders. |
| Outdoor screen between the amber lamps | Approach from the centre of the circular deck. Press Use to open the next Rift delivery. The commissioning order at the indoor desk installs the first Sphere. The first shipment then needs only parts. Each subsequent phase requires one Sphere. |
| Storage within 35 m of the centre | After Rift I, aim at the container and press Alt + F5 to link it. Only the current Rift order draws supplies. Alt + F5 disconnects storage. |
| Away from a terminal | F8 tracks the current order and gives the distance and direction to its delivery point. F6 remains available for workshop controls and stockyard supply. |

Use opens the native terminal. F8 toggles the order tracker. Walking away returns control to the remote log. Each industrial order keeps its own partial deliveries.

### First-person inspection

In **Mods → Overtime**, turn on **Enable Rift phase controls**. The setting defaults to off. In the campaign, place the Outpost before using the controls. The preview leaves deliveries and unlocks unchanged. Disable the option or use the HUB desk to restore the earned phase.

The isolated test launched by `Tools/rift-walk.ps1` starts at the Outpost desk. Aim at either screen and press Use to open its native interface. Page Up and Page Down change Rift stages, Home shows the bare platform, Insert replays deployment, End replays the cassette transfer and F10 runs the full sequence. Stage changes wait for the current motion to finish.

## Machine sequence

A HUB delivery charges the installation and ejects a data cassette at the desk. A Rift upgrade gives the player four seconds to move away, followed by a four-second lock release. Deployment takes 18 seconds for stages I–III, 26 seconds for IV–V and 36 seconds for VI–VIII. New decks stand 1.35 m above level ground. The centre and wing shaft linings extend below ground without adding placement clearance or collision. Sliding covers withdraw before the first wing lift.

The four outer pivots sit 39 m from the centre. At VI, the cylinders extend together from their concrete beds, widest sleeve first. Their eyes stay coupled to the barrel through VII and VIII. The central receiver opens in layers. Hinged covers follow each sliding jacket, then the upper sections rise from the locked collar below. Welding flashes and hot chips follow the moving joints during forward assembly.

The two support wings reach 43 m from the centre. Each has a 25 m deep concrete base with a segmented steel top plate that closes the lift pit. At IV, the side clamps slide clear and the whole base rises, carrying two three-section braces on a shared swivel bed. Each successive section sits on the one below and tapers inward at the rear. The paired beds reach 6.4, 17, 28.2, 54 and finally 85 m above the deck. The workshop yard remains separate throughout.
Loading a finished installation restores its resting pose.

| Stage | Approximate height above deck | Mechanism |
|---|---:|---|
| Landing | Deck level | Closed launch cover and rear hoist |
| I · Orbital frame | 5 m | First reflector and shuttered core |
| II · Power distribution | 7 m | Second reflector, return hoses and radiators |
| III · Containment | 10 m | Pressure bottles and reinforced jacket |
| IV · Instrumentation | 16 m | Twin lift towers, hinged outriggers and articulated armour |
| V · Field control | 34 m | Extended lift towers and four hydraulic compression rails |
| VI · Synchronisation | 96 m | Telescoping barrel and service mast |
| VII · Aperture | 186 m | Four three-joint arms |
| VIII · Alignment | 314 m | Extended launcher, indexing shrouds and discharge |

The hardware uses the metallic Sphere mesh included with the player's installation. The fixture scales to that mesh. The Steam package contains no extracted Sphere geometry.

The Field Drill uses the Mine Head mesh. Utility plans reuse the underlying game actors. Portable Rifts and the full end sequence remain future work. The discharge is a visual preview.
