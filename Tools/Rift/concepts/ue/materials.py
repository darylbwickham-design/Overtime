"""Build /Game/Lance/M_Lance and M_Base in the UE 5.6.1 Python commandlet.

The moving PMC has an identity component transform. UV0 stores two small
integers (slot % 256, slot // 256). UV1.xy and UV2.x hold the rest normal.
RigTex is a runtime 1024 x 32 PF_A32B32G32R32F texture, linear, one mip.
The three affine rows and one world Z cutoff per slot are in centimetres.
Both materials take linear RGB and a byte paint index from vertex colour.
"""
import unreal as u


DEST = "/Game/Lance"
assets = u.get_editor_subsystem(u.EditorAssetSubsystem)
tools = u.AssetToolsHelpers.get_asset_tools()
graph = u.MaterialEditingLibrary
ot = u.CustomMaterialOutputType
assets.make_directory(DEST)
u.AssetRegistryHelpers.get_asset_registry().scan_paths_synchronous([DEST], True)


# Both consumers run on vertices. Integer Load bypasses filtering and mips.
# A preview mesh without the live texture retains its undeformed geometry.
FETCH = """
uint rigWidth, rigHeight;
RigData.GetDimensions(rigWidth, rigHeight);
bool haveRig = rigWidth == 1024u && rigHeight == 32u;
int2 cell = clamp((int2)round(RigAddress.xy), int2(0,0), int2(255,31));
int3 addr = int3(4 * cell.x, cell.y, 0);
float4 a = RigData.Load(addr);
float4 b = RigData.Load(addr + int3(1,0,0));
float4 c = RigData.Load(addr + int3(2,0,0));
float cutZ = RigData.Load(addr + int3(3,0,0)).x;
"""

OFFSET = FETCH + """
if (!haveRig) return float3(0,0,0);
float4 p = float4(RestCm.xyz, 1.0);
// Collapse fully hidden triangles to avoid charging the depth and shadow
// passes for their projected area. The opacity mask also rejects them.
if (cutZ >= 99900.0) return -p.xyz;
return float3(dot(a,p), dot(b,p), dot(c,p)) - p.xyz;
"""

NORMAL_AND_CLIP = FETCH + """
if (!haveRig) return float4(0,0,1,1);
float3 n = float3(RestXY.xy, RestZ.x);
float3 worldN = float3(dot(a.xyz,n), dot(b.xyz,n), dot(c.xyz,n));
// Interpolate signed distance rather than a binary visibility value.
// This keeps the cut on the landing even through very large triangles.
float height = dot(c, float4(RestCm.xyz, 1.0));
float clearance = (height - cutZ) * 0.01;
return float4(worldN, cutZ >= 99900.0 ? -1.0 : clearance);
"""

# Keep the finish locked to the moving part in its rest frame. The pixel
# footprint attenuates both the fine brushing and the coarser aggregate.
GRAIN = """
float3 p = RestCm.xyz;
float footprint = max(length(ddx(p)), length(ddy(p)));
float grit = 1.0 - smoothstep(0.65, 3.5, footprint);
float fine = 1.0 - smoothstep(0.07, 0.55, footprint);
float3 grainCell = frac(floor(p * 0.46) * float3(.1031,.1030,.0973));
grainCell += dot(grainCell, grainCell.yzx + 33.33);
float coarse = frac((grainCell.x + grainCell.y) * grainCell.z) - .5;
float3 brushCell = frac(floor(p * float3(.16, 3.4, 2.9)) * float3(.1099,.0973,.1037));
brushCell += dot(brushCell, brushCell.zxy + 31.73);
float brush = frac((brushCell.x + brushCell.z) * brushCell.y) - .5;
return float2(coarse*grit, brush*fine);
"""

INDEX = "int id = ((int)round(saturate(PaintByte) * 255.0)) % 20;\n"
ALBEDO = INDEX + """
if (id == 14) return float3(.0004,.0005,.0006);
if (id == 12 || id == 13) return Colour;
if (id == 18) {
    // Fissured green stone, in part coordinates so the strata travel with the gimbal.
    float3 s = RestXYZ * float3(.209,.137,.256);
    float3 q = s + .59*sin(s.yzx*1.77) + .28*sin(s.zxy*3.63) + .12*sin(s.xyz*6.31);
    float edge = sin(q.x+q.z*.56)+sin(q.y+q.x*.65)+sin(q.z-q.y*.39);
    float vein = 1.-smoothstep(.012,.091,abs(edge + .19*Grain.x));
    float3 stone = lerp(float3(.033,.043,.049),float3(.139,.214,.138),smoothstep(-.83,2.27,edge+.53*Grain.x));
    return saturate(stone*(.99+.32*Grain.x+.17*Grain.y) + float3(.072,.105,.067)*vein);
}
float speck = (id == 15) ? .132 : .045;
float brush = (id == 1 || id == 7 || id == 8 || id == 11) ? .105 : .027;
return saturate(Colour * (1.0 + speck * Grain.x + brush * Grain.y));
"""

FINISH = INDEX + """
// Metallic, roughness, specular. Most large panels are painted metal.
float3 pbr = float3(.13,.36,.48);
if (id == 0) pbr = float3(.52,.406,.49);
if (id == 1) pbr = float3(.76,.337,.48);
if (id == 2) pbr = float3(.235,.485,.39);
if (id == 3) pbr = float3(.061,.306,.51);
if (id == 4) pbr = float3(.166,.438,.45);
if (id == 6) pbr = float3(.624,.315,.49);
if (id == 7) pbr = float3(.863,.266,.48);
if (id == 8) pbr = float3(.887,.217,.50);
if (id == 9 || id == 10) pbr = float3(.241,.139,.61);
if (id == 11) pbr = float3(.955,.193,.51);
if (id == 12 || id == 13) pbr = float3(.06,.207,.41);
if (id == 14) return float3(0,1,0);
if (id == 15) pbr = float3(.013,.883,.344);
if (id == 18) pbr = float3(.518,.37,.48);
pbr.y = saturate(pbr.y + Grain.x * (id == 15 ? .089 : .031) + Grain.y * .064);
return pbr;
"""

EMIT = INDEX + """
float pulse = saturate(ChargeLevel);
if (id == 12) return Colour * (2.35 + 12.0 * pulse);
if (id == 13) return float3(13.0,3.9,.21) * (1. + .72 * pulse);
// Flux conductors brighten as the docking head advances up the array.
// The transferable blue-white packets are unit spheres in rest space.
if (id == 19) {
    float load = saturate((Clearance.z-13.)/83.);
    float charge = .22 + load*1.61 + .39*pulse;
    float packet = smoothstep(8.,28.,abs(LocalPoint.z));
    float edgeHot = pow(abs(2.*saturate(-LocalPoint.y*.01)-1.),4.);
    return lerp(float3(.34,9.,42.),float3(22.,48.,65.),packet)
        * charge * (.78 + .74 * edgeHot);
}
return float3(0,0,0);
"""


def build(name, moving):
    path = DEST + "/" + name
    if assets.does_asset_exist(path):
        mat = assets.load_asset(path)
    else:
        mat = tools.create_asset(name, DEST, u.Material, u.MaterialFactoryNew())
    if not isinstance(mat, u.Material):
        raise RuntimeError("Expected a material at " + path)
    graph.delete_all_material_expressions(mat)
    blend = u.BlendMode.BLEND_MASKED if moving else u.BlendMode.BLEND_OPAQUE
    mat.set_editor_property("blend_mode", blend)
    mat.set_editor_property("two_sided", True)
    mat.set_editor_property("tangent_space_normal", not moving)
    if moving:
        mat.set_editor_property("opacity_mask_clip_value", 0.5)

    def node(cls, x, y, **properties):
        obj = graph.create_material_expression(mat, cls, x, y)
        if obj is None:
            raise RuntimeError("Cannot create " + str(cls))
        for key, val in properties.items():
            obj.set_editor_property(key, val)
        return obj

    def wire(src, target, pin=""):
        obj, output = src if isinstance(src, tuple) else (src, "")
        if not graph.connect_material_expressions(obj, output, target, pin):
            raise RuntimeError(f"Connection failed {obj.get_name()}.{output} -> {target.get_name()}.{pin}")

    def connect(source, prop):
        key = getattr(u.MaterialProperty, "MP_" + prop)
        if not graph.connect_material_property(source, "", key):
            raise RuntimeError(f"Could not bind {name}.{prop}")

    def formula(label, x, y, size, code, **links):
        inputs = []
        for key in links:
            item = u.CustomInput()
            item.set_editor_property("input_name", key)
            inputs.append(item)
        obj = node(u.MaterialExpressionCustom, x, y, description=label,
                   output_type=getattr(ot, "CMOT_FLOAT" + str(size)), inputs=inputs, code=code)
        for key, src in links.items():
            wire(src, obj, key)
        return obj

    def varying(source, y):
        var = node(u.MaterialExpressionVertexInterpolator, -925, y)
        wire(source, var, "VS")
        return var

    pos = node(u.MaterialExpressionLocalPosition, -1830, 162)
    colour = node(u.MaterialExpressionVertexColor, -1330, -602)
    alpha = (colour, "A")
    energy = node(u.MaterialExpressionScalarParameter, -972, -113,
                  parameter_name="Energy", default_value=0.0)
    if moving:
        default = u.load_asset("/Engine/EngineResources/WhiteSquareTexture")
        if not default:
            raise RuntimeError("Missing rig preview texture")
        tex = node(u.MaterialExpressionTextureObjectParameter, -1845, 394,
                   texture=default, parameter_name="RigTex",
                   sampler_type=u.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
        uv = [node(u.MaterialExpressionTextureCoordinate, -1828, 735 + 148*i,
                   coordinate_index=i) for i in range(3)]
        vs = dict(RigData=tex, RigAddress=uv[0], RestCm=pos)
        offset = formula("Rigid pose in centimetres", -1261, 229, 3, OFFSET, **vs)
        payload = formula("World normal and signed height", -1261, 682, 4,
                          NORMAL_AND_CLIP, RestXY=uv[1], RestZ=uv[2], **vs)
        normal_clip = varying(payload, 694)
        side = node(u.MaterialExpressionTwoSidedSign, -926, 868)
        normal = formula("Two-sided world normal", -507, 678, 3,
                         "return normalize(WorldN.xyz + float3(0,0,1e-8)) * FaceSign;",
                         WorldN=normal_clip, FaceSign=side)
        mask = formula("Crop to landing", -514, 434, 1,
                       "return step(0.0, FrameData.w);", FrameData=normal_clip)
        connect(offset, "WORLD_POSITION_OFFSET")
        connect(normal, "NORMAL")
        connect(mask, "OPACITY_MASK")

    rest = varying(pos, -922) if moving else pos
    grain = formula("Filtered machining and aggregate", -709, -918, 2, GRAIN, RestCm=rest)
    base = formula("Linear enamel", -367, -1037, 3, ALBEDO,
                   PaintByte=alpha, Colour=colour, Grain=grain, RestXYZ=rest)
    properties = FINISH if moving else FINISH.replace(".235,.485,.39", ".02,.75,.38")
    finish = formula("Alloy and coating", -698, -598, 3, properties,
                     PaintByte=alpha, Grain=grain)
    field_coords = formula("Flux height", -564, 182, 3, "return float3(0.,0.,Payload.w);",
                           Payload=normal_clip) if moving else colour
    emit = formula("Charge and signals", -343, -113, 3, EMIT,
                   Colour=colour, PaintByte=alpha, ChargeLevel=energy,
                   Clearance=field_coords, LocalPoint=rest)
    connect(base, "BASE_COLOR")
    for i, prop in enumerate(("METALLIC", "ROUGHNESS", "SPECULAR")):
        channel = node(u.MaterialExpressionComponentMask, -314, -662 + 137*i,
                       r=i == 0, g=i == 1, b=i == 2, a=False)
        wire(finish, channel)
        connect(channel, prop)
    connect(emit, "EMISSIVE_COLOR")
    graph.recompile_material(mat)
    if not assets.save_loaded_asset(mat, False):
        raise RuntimeError("Save failed " + path)
    u.log("LANCE MATERIAL SAVED " + mat.get_path_name())


build("M_Lance", True)
build("M_Base", False)
