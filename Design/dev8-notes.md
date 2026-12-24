Early machine visual and animation performance pass.

Preserved the machining centre feed handwheel geometry across viewing distances
to prevent its thin rim collapsing into jagged triangles at an LOD transition.

Scope covers Ore Crusher, Smelting Furnace, Rolling Mill, Machining Center,
Mechanical Assembler, Ore Separator, Timber Splitter, Workshop Bench,
Alloy Furnace, Rotary Kiln, Industrial Mixer, Assembly Line and Coil Winder,
Sample Crusher, Crucible Furnace and Workshop Press.

Removed the added crusher hopper plates that intruded into the crushing chamber.
Dropped mod items now provide bounding-box surfaces for placement traces as well
as their existing interaction targets, allowing subsequent drops to stack.
Crusher rolls have shaped hardened-steel teeth.
The belt-opening backing sits ahead of the saved connection pin to conceal the
normal inventory handoff and belt end cap. Saved belt connection locations are preserved.
Early industrial machines use a dedicated finish with stable palette samples,
primary painted casings, secondary teal trim, neutral frames and fixed safety colours.
Duplicate triangles were removed where detected.
Portable machines retain white cartridges and their existing process mechanisms.

Early machine presentation respects the factory significance flag and uses
distance and recent visibility to reduce updates. Production remains authoritative
in the factory. Distant or hidden machines stop posing every moving component.
Recipe progress is read directly when visual updates resume.

Build and asset checks are performed locally. In-game visual approval and measured
large-factory profiling are pending. No claim of measured FPS improvement or
equivalence to vanilla's complete rendering architecture is made.
