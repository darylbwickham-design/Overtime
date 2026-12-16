# Overtime • Copper works

Start with Basic Steel Production at the HUB. The first workshop can make useful parts without any of the optional research. The old dry smelting line still supplies copper rods.

## Where the second belt goes

At full speed a separator takes 24 Copper Strip per minute and stamps 40 Electrical Contacts. Four Copper Trimmings leave the other outlet. Send all four into an Alloy Furnace with 20 Tin Ingots for 28 Tin-Copper Solder per minute. The pair draws 17 MW. Solder feeds the lead and control board lines.

Three separators on Stamped Contacts can instead supply one furnace. At 31 MW, 72 strips yield 120 contacts and 9 Blister Copper per minute. Return the metal to the rolling mills. Give the return belt priority so the scrap outlet stays clear.

## District smelting

Research **Smelter Gas Recovery** below Mineral Recovery in Fluid Processing. A line fed with 60 Chalcopyrite and 22.5 Kiln Flux per minute runs one matte kiln, one conversion kiln and one separator. The two kilns together consume the listed flux. The first takes 15 and the second takes 7.5.

| Process | Input per minute | Output per minute |
|---|---|---|
| Copper Matte | 60 chalcopyrite + 15 flux | 45 matte |
| Air-Blown Matte Conversion | 45 matte + 7.5 flux | 7.5 castings + 30 m³ gas |
| Converter Slag Separation | 7.5 castings | 90 blister copper + 15 slag |
| Wet Chalk Scrubbing | 30 m³ gas + 15 ground chalk + 30 m³ water | 15 gypsum |
| Slag Aggregate Panel | 15 slag + 7.5 chalk concrete + 7.5 wire mesh + 15 m³ water | 7.5 precast panels |

These five machines draw 65 MW at 100%. The 75 copper/min direct converter remains useful when space, water or demand for slag products is limited. With the new route, either a full gas pipe or a blocked slag belt will eventually stop copper output. Start the scrubber and panel press before the second kiln.

## Two lines and a shared tankhouse

**Copper Electrorefining** needs Smelter Gas Recovery, Foil Rolling and the Bauxite Refinement milestone. Prime research with the original acid line or use a batch of recovered gas. Split the gas from two full lines between one acid reactor and one scrubber. The reactor supplies 30 m³/min acid makeup for four refining baths.

| Plants at 100% | Jobs |
|---|---|
| 4 rotary kilns, 2 separators | Matte, conversion and slag separation |
| 1 reactor, 1 mixer | Contact process acid and wet chalk scrubbing |
| 4 alloy furnaces, 4 reactors, 4 separators | Cast anodes, refine copper and strip racks |
| 4 rolling mills | Two on cathode rod and two on cathode foil |
| 2 ore washers | Recover copper flakes and caterium concentrate from anode slime |
| 2 rotary kilns, 2 hydraulic presses | Turn gypsum into concrete and bind slag into grinding wheels |

Allow **432 MW** for these 30 machines, excluding power for upstream production, extraction and transport. All rates below are per minute.

- Supply 120 chalcopyrite, 45 flux, 90 m³ water, 15 ground chalk, 30 coke and 30 clinker.
- Collect 120 copper rods, 240 foil, 60 chalk concrete, 15 grinding wheels, 7.5 copper flakes and 7.5 caterium concentrate.
- Keep the two 120/min foil outputs separate until a belt can take 240/min. Leave both recovery outlets clear. A backed-up residue tray stops cathode stripping.

## Process review

| Previous behaviour | Current behaviour |
|---|---|
| A washer produced copper matte | The washer removes soluble material. Filter cake and flux go to the kiln. |
| A copper coil consumed cast metal | The winding recipe consumes drawn wire. |
| A heat exchanger consumed electrical coils | Tubes carry the fluid, with strip and sheet forming the fins. |
| Water and mineral salts made acid | Sulphur supplies the basic route. Captured conversion gas supplies the alternate. |
| Water alone refined washed laterite | The late alumina line consumes caustic digestion liquor. |
| Alumina powder counted as metal in aircraft alloy | Primary aluminium is alloyed with copper. Fired alumina and clay make refractory brick. |
| Refinery residue became a structural vane | The vanes use alloy skins, rivets and a spindle, with a steel spar option. |

These recipes use game units and existing buildings. Oxidation, gas collection, casting and electrolysis are simplified. The process reactor stands in for a tankhouse, and the separator handles lifted cathodes. This build has no dedicated converter, electrodes that wear out, or separate oxygen plant. The workshop route also abstracts fire refining and casting. The local association of tin with siderite and caterium with anode residue is fictional.

The checks in Tools/check-copper.cjs balance five lines at nominal speed. Tools/cross-check.cjs checks ports and unlock paths. Neither simulates player routing, power interruptions or save migration.

Process references include the [EPA copper smelting overview](https://www.epa.gov/sites/default/files/2020-11/documents/c12s03.pdf), [EPA limestone scrubber guide](https://www.epa.gov/sites/default/files/2021-05/documents/wet_and_dry_scrubbers_section_5_chapter_1_control_cost_manual_7th_edition.pdf), [Copper Development Association tube and sheet study](https://www.copper.org/environment/sustainability/pdfs/copper_life_cycle_assessment_tube_and_sheet.pdf) and [Aluminum Association alloy families](https://www.aluminum.org/standards).

