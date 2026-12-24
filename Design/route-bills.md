# Candidate route book

Design only. Names in the first column are internal test IDs. Earliest tier assumes the required research and other available branches.

| ID | Unlock | Tier | Station | Seconds | In per batch | Out per batch |
|---|---|---:|---|---:|---|---|
|StarterScreen|Logistics|1|Ore Separator|6|6 Siderite|6 Crushed Siderite + 2 Screenings|
|DryMix|Logistics|1|Mechanical Assembler|6|2 Screenings + 2 Ground Chalk|2 Chalk Concrete|
|FineMix|Field metallurgy|1|Mechanical Assembler|10|3 Mineral Filler + 3 Ground Chalk|3 Chalk Concrete|
|SeedMealEarly|Timber and Charcoal|1|Ore Crusher|30|1 Tree Seed|2 Biomass|
|FibreMealEarly|Field fuel and fibre|1|Ore Crusher|60|1 Fibre Seed|2 Biomass|
|AshFill|Timber and Charcoal|1|Mechanical Assembler|30|1 Ash + 5 Ground Chalk|4 Chalk Concrete|
|SlagBase|Timber and Charcoal|1|Ore Crusher|12|2 Furnace Slag|1 Aggregate|
|BaseMix|Timber and Charcoal|1|Mechanical Assembler|6|2 Aggregate + 2 Ground Chalk|2 Chalk Concrete|
|ReturnBar|Continuous Rolling|1|Smelting Furnace|20|3 Iron Offcuts|2 Iron Billet|
|WireEnds|Continuous Rolling|1|Smelting Furnace|30|2 Copper Trimmings|1 Blister Copper|
|ShortFilter|Production Tooling|2|Assembly Line|60|2 Cloth Scrap + 1 Plant Fibre|1 Filter Cloth|
|OilPolish|District freight|4|Filter Press|60|3 Dirty Lubricating Oil|2 Lubricating Oil|
|GiltContact|Integrated ironworks|3|Alloy Furnace|10|4 Gold Concentrate + 4 Blister Copper|8 Electrical Contact|
|GritMix|Logistics|1|Mechanical Assembler|18|5 Silica Grit + 5 Ground Chalk|5 Chalk Concrete|
|MatteCampaign|Field metallurgy|1|Smelting Furnace|12|12 Chalcopyrite + 2 Charcoal|10 Blister Copper + 2 Copper Smelter Slag|
|CopperRecovery|Field metallurgy|1|Ore Crusher|12|2 Copper Smelter Slag|1 Copper Flakes|
|RecoveredBar|Field metallurgy|1|Smelting Furnace|12|1 Copper Flakes|1 Blister Copper|
|TinStarter|Logistics|1|Ore Separator|18|2 Heavy Sand|1 Cassiterite + 1 Silica Grit|
|TinBatch|Logistics|1|Smelting Furnace|18|1 Cassiterite|1 Tin Ingot|
|TinnedWire|Logistics|1|Machining Center|18|1 Tin Ingot + 3 Copper Rod|8 Wire|
|GradedSand|Optical Inspection|9|Ore Separator|12|6 Heavy Sand|3 Cassiterite + 2 Foundry Sand + 1 Silica Grit|
|SectionStandard|Alloy Sampling|8|Precision Assembler|12|2 Alloy Coupon + 1 First Surface Mirror + 2 Polished Section + 2 Test Record|3 Calibration Standard|
|SortedCharge|Certified Alloys|9|Alloy Furnace|10|4 Steel Coil + 1 Calibration Standard + 3 Iron Offcuts|8 Bearing Steel|
|ClothCartridge|Industrial Manufacturing|6|Mechanical Assembler|12|2 Wire Mesh + 2 Filter Cloth + 1 Carbon Black|4 Filter Media|
|GritBond|Industrial Manufacturing|6|Mechanical Assembler|12|4 Silica Grit + 2 Mill Scale + 1 Chalk Concrete|2 Grinding Wheel|
|BlendedBinder|Coal Power|3|Rotary Kiln|6|1 Fly Ash + 1 Ash + 2 Ground Chalk + 2 Condensate|5 Ash Binder + 2 Water|

## Linked production cells

Average rates per minute from integer batches over 30 minutes. Inputs are supplied from outside each cell. Outputs include unsold surplus. Repeated stations require separate machines.

| Cell | External supply | Net output |
|---|---|---|
|First building line|60 Siderite + 20 Ground Chalk|60 Crushed Siderite + 20 Chalk Concrete|
|Timber to iron and construction|10 Wood + 60 Crushed Siderite + 15 Ground Chalk|50 Iron Billet + 13 Chalk Concrete + 4 Biomass|
|Tin detour|60 Siderite + 10 Copper Rod + 16.67 Ground Chalk|60 Crushed Siderite + 26.67 Wire + 16.67 Chalk Concrete|
|Copper recovery|60 Chalcopyrite + 10 Charcoal|55 Blister Copper|
|Gold and roads|60 Calaverite + 24 Blister Copper + 6 Ground Chalk|48 Electrical Contact + 36 Backfill|
|Iron sheet|34 Iron Billet|30 Rolled Sheet|
|Wire|20 Copper Rod|60 Wire + 0.83 Blister Copper|
|Filters|13 Plant Fibre|7 Filter Cloth|
|Polishing|4 Bearing Set + 2 Lubricating Oil|3 Worn Bearing|
|Filler|48 Ground Chalk|6 Silica Flour + 18 Chalk Concrete|
|Fibre|20 Leaves|20 Plant Fibre + 2 Biomass|
|Foundation kit variant|10 Calaverite + 4 Blister Copper + 1 Ground Chalk + 30 Chalk Concrete + 13 Rebar|8 Electrical Contact + 3 Precast Kit|
|Gold with tin and construction|33.33 Calaverite + 13.33 Blister Copper + 18.33 Ground Chalk + 5 Copper Rod|26.67 Electrical Contact + 18.33 Chalk Concrete + 13.33 Wire|
|Bearing service|0.93 Bearing Set + 2.33 Lubricating Oil + 0.7 Tin Ingot|0.23 Bronze Swarf|
|Optical sand recovery|48 Fluorite + 1 Mill Scale + 0.5 Chalk Concrete|60 SAM Concentrate + 4 Foundry Sand + 6 Tin Ingot + 1 Grinding Wheel|
|Reference standards|4 Core Sample + 4 Silica Grit + 2 Rolled Sheet + 4 Alloy Coupon + 2 First Surface Mirror + 4 Test Record + 24 Steel Coil + 18 Iron Offcuts|48 Bearing Steel|
|Industrial filters|13 Plant Fibre + 7 Wire Mesh + 3.5 Carbon Black|14 Filter Media|
|Binder|10 Wood + 2 Fly Ash + 4 Ground Chalk + 4 Condensate|10 Charcoal + 10 Ash Binder + 4 Water + 4 Biomass|
|Partial use of screenings|60 Siderite + 6 Ground Chalk|60 Crushed Siderite + 14 Screenings + 6 Chalk Concrete|