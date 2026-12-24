"""Static subassemblies for the Outpost, with a single shared PBR paint library."""
from pathlib import Path
source=Path(__file__).with_name('bake.py').read_text()
exec(source[:source.index('def tex(')])
g=u.MaterialEditingLibrary
paint_patch=p.name=='OTDrill'
name='M_OutpostPaint' if paint_patch else 'M_Rift10'
mat=lib.load_asset(dest+'/'+name) if lib.does_asset_exist(dest+'/'+name) else tools.create_asset(name,dest,u.Material,u.MaterialFactoryNew())
g.delete_all_material_expressions(mat)
def create(t,**opts):
    m=g.create_material_expression(mat,t,-1000,0)
    for k,v in opts.items():m.set_editor_property(k,v)
    return m
def formula(code,typ,prop,**inputs):
    pins=[]
    for k in inputs:
        pin=u.CustomInput()
        pin.set_editor_property('input_name',k)
        pins.append(pin)
    out=create(u.MaterialExpressionCustom,code=code,output_type=typ,inputs=pins)
    for k,v in inputs.items():assert g.connect_material_expressions(v,'',out,k)
    assert g.connect_material_property(out,'',getattr(u.MaterialProperty,'MP_'+prop))
uv=create(u.MaterialExpressionTextureCoordinate)
pulse=create(u.MaterialExpressionScalarParameter,parameter_name='Charge',default_value=0.)
ot=u.CustomMaterialOutputType
palette=json.loads(((p.parent/'OTRift' if paint_patch else p)/'palette.json').read_text())
def paint(key,i,j):
    inputs={}
    code='int idx=clamp((int)floor(Coord.x*16.0),0,15);\n'
    if key=='BASE_COLOR':
        code+='if(idx==14) return float3(.009,.012,.017)*smoothstep(.538,.668,Coord.y);\n'
        if paint_patch:
            inputs={f'C{k}':create(u.MaterialExpressionScalarParameter,parameter_name=f'Swatch{k}',default_value=-1.) for k in range(6)}
            # The central shutters, locking shoes and annular inlays use
            # the off-white trim tile, separate from the white shell enamel.
            for channel,start in [('orange',0),('white',3),('trim',3)]:
                cell=next(k for k,row in enumerate(palette) if row[0]==channel)
                code+=f'if(C0>=0 && idx=={cell})return float3(C{start},C{start+1},C{start+2});\n'
            # Only the platform's gold linework follows the primary paint.
            # Station.cpp marks those components, leaving actual gold and LEDs alone.
            gold=next(k for k,row in enumerate(palette) if row[0]=='gold')
            inputs['DeckLines']=create(u.MaterialExpressionScalarParameter,parameter_name='DeckLines',
                                       use_custom_primitive_data=True,primitive_data_index=20)
            code+=f'if(C0>=0 && idx=={gold} && DeckLines>.5)return float3(C0,C1,C2);\n'
    for k,row in enumerate(palette):
        vals=','.join('%.5f'%v for v in row[i:j])
        code+=f'if(idx=={k}) return '+('float3('+vals+')' if j-i==3 else vals)+';\n'
    if key=='BASE_COLOR' and mat.get_name() in ('M_RiftStroke','M_OutpostTravel'):
        # Shadow the buried part of a travelling stem. Attenuate all finishes,
        # including luminous strips, before reaching the concealed lower stop.
        code=code.replace('return float3(', 'return smoothstep(2.,103.,Pos.z-WellZ)*float3(')
        formula(code+'return 0;',ot.CMOT_FLOAT3,key,Coord=uv,Pos=world,WellZ=floor,**inputs)
    else:
        formula(code+'return 0;',ot.CMOT_FLOAT3 if j-i==3 else ot.CMOT_FLOAT1,key,Coord=uv,**inputs)
paint('BASE_COLOR',1,4)
paint('METALLIC',4,5)
paint('ROUGHNESS',5,6)
formula('return Coord.x>=.875?0.:.5;',ot.CMOT_FLOAT1,'SPECULAR',Coord=uv)
formula('return Coord.x>=.875?0.:1.;',ot.CMOT_FLOAT1,'AMBIENT_OCCLUSION',Coord=uv)
formula("""int idx=(int)floor(Coord.x*16.);
if(idx==12) return float3(.09,1.6,2.25)*(1.0+15.*Pulse);
if(idx==13) return float3(2.,.55,.04)*(1.+Pulse*6.);
if(idx==7) return float3(2.,.34,.05)*Pulse;
if(idx==11) return float3(.22,.85,1.)*Pulse;
return 0;""",ot.CMOT_FLOAT3,'EMISSIVE_COLOR',Coord=uv,Pulse=pulse)
g.recompile_material(mat)
lib.save_loaded_asset(mat,False)
if paint_patch or p.parent.name=='OTDetails':
    # During a stroke only, hide the length of a telescoping member still
    # inside the launch well. The normal opaque finish takes over at rest.
    key='M_OutpostTravel' if paint_patch else 'M_RiftStroke'
    mat=lib.load_asset(dest+'/'+key) if lib.does_asset_exist(dest+'/'+key) else tools.create_asset(key,dest,u.Material,u.MaterialFactoryNew())
    g.delete_all_material_expressions(mat)
    mat.set_editor_property('blend_mode',u.BlendMode.BLEND_MASKED)
    uv=create(u.MaterialExpressionTextureCoordinate)
    pulse=create(u.MaterialExpressionScalarParameter,parameter_name='Charge',default_value=0.)
    floor=create(u.MaterialExpressionScalarParameter,parameter_name='WellZ',default_value=-1000000.)
    world=create(u.MaterialExpressionWorldPosition)
    paint('BASE_COLOR',1,4)
    paint('METALLIC',4,5)
    paint('ROUGHNESS',5,6)
    formula('return step(WellZ,Pos.z);',ot.CMOT_FLOAT1,'OPACITY_MASK',Pos=world,WellZ=floor)
    formula("""int idx=(int)floor(Coord.x*16.);
float3 c=0;
if(idx==12) c=float3(.09,1.6,2.25)*(1.+15.*Pulse);
if(idx==13) c=float3(2.,.55,.04)*(1.+Pulse*6.);
if(idx==7) c=float3(2.,.34,.05)*Pulse;
if(idx==11) c=float3(.22,.85,1.)*Pulse;
return c*smoothstep(16.,114.,Pos.z-WellZ);""",ot.CMOT_FLOAT3,'EMISSIVE_COLOR',Coord=uv,Pulse=pulse,Pos=world,WellZ=floor)
    g.recompile_material(mat)
    lib.save_loaded_asset(mat,False)
    mat=lib.load_asset(dest+'/'+name)
if paint_patch:
    exec(Path(__file__).with_name('bake-bench.py').read_text())
else:
    exec(source[source.index('def mesh('):source.index('for f in sorted(raw.glob(\'SM_')])
    for key in json.loads((p/'meshes.json').read_text()):
        a=dest+'/'+key
        if lib.does_asset_exist(a):continue
        spec=json.loads((raw/(key+'.json')).read_text())
        m=mesh(spec['v'],spec['tri'],spec['n'],[(x,y,x,y) for x,y in spec['uv']])
        o=u.GeometryScriptCreateNewStaticMeshAssetOptions()
        o.enable_collision=False
        o.enable_recompute_tangents=True
        obj=u.GeometryScript_NewAssetUtils.create_new_static_mesh_asset_from_mesh(m,a,o)[0]
        assert obj,key
        obj.set_material(0,mat)
        if len(spec['tri'])>2800:
            editor.set_lods(obj,u.StaticMeshReductionOptions(False,[u.StaticMeshReductionSettings(r,d) for r,d in [(1,1),(.63,.15),(.32,.044)]]))
        if any(('_'+n+'_') in key for n in ['Deck','Console','Breech','Barrel','Rail','Strut','Gantry','Shield','Seat','Jaw','Knuckle','Shroud','Footing','Brace','Toe','Pile','Saddle','Stay']):
            if not obj.get_editor_property('body_setup'):editor.add_simple_collisions(obj,u.ScriptingCollisionShapeType.BOX)
            body=obj.get_editor_property('body_setup')
            body.set_editor_property('collision_trace_flag',u.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
            body.set_editor_property('double_sided_geometry',True)
        lib.save_loaded_asset(obj,False)
        u.log('RIFT '+key)
    u.log('HIGHWATER ART COMPLETE')
