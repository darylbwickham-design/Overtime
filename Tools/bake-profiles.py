from pathlib import Path
base=Path(__file__).with_name('bake.py').read_text()
exec(base[:base.index("labels=json")].replace("('.png' if name.startswith('I_') else '.tga')","'.png'"))
def shader(name):
    mat=lib.load_asset(dest+'/'+name) if lib.does_asset_exist(dest+'/'+name) else tools.create_asset(name,dest,u.Material,u.MaterialFactoryNew())
    mat.set_editor_property('used_with_instanced_static_meshes',True)
    g.delete_all_material_expressions(mat)
    return mat
def sample(mat,key,kind,sampler,y):
    sm=g.create_material_expression(mat,u.MaterialExpressionTextureSampleParameter2D if field6 else u.MaterialExpressionTextureSample,-600,y)
    if field6:sm.set_editor_property('parameter_name',key.capitalize())
    sm.set_editor_property('texture',tex(('T_Field6' if field6 else 'T_V3')+key,kind,kind==c.TC_BC7))
    sm.set_editor_property('sampler_type',sampler)
    return sm
field6=(raw/'SM_FieldMotor.json').exists()
mat=shader('M_Field6' if field6 else 'M_V3Stock')
if field6:
    def expr(t,**props):
        obj=g.create_material_expression(mat,t,-1200,0)
        for k,v in props.items():obj.set_editor_property(k,v)
        return obj
    def formula(code,typ,**inputs):
        pins=[]
        for k in inputs:
            pin=u.CustomInput()
            pin.set_editor_property('input_name',k)
            pins.append(pin)
        obj=expr(u.MaterialExpressionCustom,code=code,output_type=typ,inputs=pins)
        for k,v in inputs.items():assert g.connect_material_expressions(v,'',obj,k)
        return obj
    ot=u.CustomMaterialOutputType
    uv=expr(u.MaterialExpressionTextureCoordinate)
    factory=expr(u.MaterialExpressionScalarParameter,parameter_name='Industrial',default_value=0.)
    coords=formula('float2 p=floor(T*8); return (abs(Industrial-1)>.5 && p.y<4) ? (p+0.5)/8 : T;',ot.CMOT_FLOAT2,T=uv,Industrial=factory)
    colors={f'C{i}':expr(u.MaterialExpressionScalarParameter,parameter_name=f'Swatch{i}',default_value=-1.) for i in range(6)}
for key,kind,mode,y,fields in [('finish',c.TC_BC7,s.SAMPLERTYPE_COLOR,0,[('RGB','BASE_COLOR')]),('normal',c.TC_NORMALMAP,s.SAMPLERTYPE_NORMAL,300,[('RGB','NORMAL')]),('surface',c.TC_MASKS,s.SAMPLERTYPE_MASKS,600,[('G','METALLIC'),('B','ROUGHNESS')])]:
    sm=sample(mat,key,kind,mode,y)
    if field6:assert g.connect_material_expressions(coords,'',sm,'UVs')
    if field6 and key=='finish': albedo=sm
    if field6 and key=='surface':
        lit=g.create_material_expression(mat,u.MaterialExpressionMultiply,-210,-180)
        assert g.connect_material_expressions(albedo,'RGB',lit,'A')
        assert g.connect_material_expressions(sm,'R',lit,'B')
        heat=expr(u.MaterialExpressionScalarParameter,parameter_name='ThermalResponse',use_custom_primitive_data=True,primitive_data_index=14)
        glow=formula('return LightRGB*lerp(1.0,2.7*(1.0+Heat),saturate(Industrial));',ot.CMOT_FLOAT3,LightRGB=lit,Heat=heat,Industrial=factory)
        assert g.connect_material_property(glow,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
    for pin,prop in fields:
        if field6 and prop=='BASE_COLOR':
            paint=formula("""
float3 base=Albedo.rgb;
// Reduce baked grain on large, neutral metal panels. Retain printed colour.
float spread=max(base.r,max(base.g,base.b))-min(base.r,min(base.g,base.b));
float metalPanel=saturate(1-abs(Industrial-1))*(1-smoothstep(.04,.14,spread))*smoothstep(.018,.08,base.g)*(1-smoothstep(.58,.84,base.g));
// Broad plate finishes settle to stable reflectance levels. Keep the
// transitions continuous so texture filtering cannot create hard outlines.
float luma=dot(base,float3(.2126,.7152,.0722));
float steel=.018+.047*smoothstep(.028,.048,luma)+.105*smoothstep(.099,.13,luma)+.17*smoothstep(.235,.28,luma)+.20*smoothstep(.425,.48,luma);
base=lerp(base,steel.xxx+(base-luma)*.5,metalPanel*.94);
float2 cell=floor(T*8);
float tile=cell.x+8*cell.y;
float3 pri=float3(C0,C1,C2), sec=float3(C3,C4,C5);
if(C0<0)return base;
float3 coat=base;
if(Industrial>2.5){
 if(tile==6) coat=pri;
 if(tile==8) coat=sec;
}else if(Industrial>1.5){
 if(tile==6) coat=pri;
 if(tile==2) coat=sec;
}else if(Industrial<.5){
 if(tile>=32) return base;
 if(tile==6 || tile==31) coat=pri;
 if(tile==5) return float3(.82,.83,.81);
 if(tile==1) coat=lerp(base,sec,.45);
}else{
 float orange=smoothstep(.12,.35,base.r-base.g)*smoothstep(.025,.09,base.g-base.b);
 coat=lerp(base,pri,orange);
}
return max(coat,0);
""",ot.CMOT_FLOAT3,Albedo=sm,T=uv,Industrial=factory,**colors)
            assert g.connect_material_property(paint,'',u.MaterialProperty.MP_BASE_COLOR)
        elif field6 and prop=='NORMAL':
            normal=formula('return float3(0,0,1);',ot.CMOT_FLOAT3,Nrm=sm)
            assert g.connect_material_property(normal,'',u.MaterialProperty.MP_NORMAL)
        elif field6 and prop=='ROUGHNESS':
            rough=formula('return lerp(.55,.38,smoothstep(.24,.72,Surf.g));',ot.CMOT_FLOAT1,Surf=sm)
            assert g.connect_material_property(rough,'',u.MaterialProperty.MP_ROUGHNESS)
        else:assert g.connect_material_property(sm,pin,getattr(u.MaterialProperty,'MP_'+prop))
g.recompile_material(mat)
lib.save_loaded_asset(mat)
labels={f.stem[3:]:'bars' for f in raw.glob('SM_*.json')}
materials={'bars':mat}
early_file=p/'early-pass.json'
if early_file.exists():
    early_spec=json.loads(early_file.read_text())
    # Independent instance confines this pass to the pre-delivery machines.
    early=lib.load_asset(dest+'/MI_EarlyPaint') if lib.does_asset_exist(dest+'/MI_EarlyPaint') else tools.create_asset('MI_EarlyPaint',dest,u.MaterialInstanceConstant,u.MaterialInstanceConstantFactoryNew())
    g.set_material_instance_parent(early,mat)
    g.set_material_instance_scalar_parameter_value(early,'Industrial',3.)
    for key,kind,srgb in [('finish',c.TC_BC7,True),('surface',c.TC_MASKS,False)]:
        image=tex('T_Early'+key,kind,srgb)
        g.set_material_instance_texture_parameter_value(early,key.capitalize(),image)
    g.update_material_instance(early)
    lib.save_loaded_asset(early)
    materials['early']=early
    for key in early_spec['assets']:labels[key]='early'
if 'Port5Lining' in labels:
    for name,brightness in [('Port5Dark',.001),('Port5Lamp',.21)]:
        part=shader('M_'+name)
        colour=g.create_material_expression(part,u.MaterialExpressionConstant3Vector,-530,0)
        colour.set_editor_property('constant',u.LinearColor(brightness,brightness,brightness,1.0))
        assert g.connect_material_property(colour,'',u.MaterialProperty.MP_BASE_COLOR)
        if name=='Port5Lamp':
            signal=g.create_material_expression(part,u.MaterialExpressionVectorParameter,-530,215)
            signal.set_editor_property('parameter_name','Signal')
            signal.set_editor_property('default_value',u.LinearColor(0,0,0,1))
            assert g.connect_material_property(signal,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
        g.recompile_material(part)
        lib.save_loaded_asset(part)
        materials[name]=part
    # The flashlight must not reveal a flat end cap inside the conveyor.
    void=shader('M_PortVoid')
    void.set_editor_property('shading_model',u.MaterialShadingModel.MSM_UNLIT)
    black=g.create_material_expression(void,u.MaterialExpressionConstant3Vector,-400,0)
    black.set_editor_property('constant',u.LinearColor(0,0,0,1))
    assert g.connect_material_property(black,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
    g.recompile_material(void)
    lib.save_loaded_asset(void,False)
    assert void.get_editor_property('shading_model')==u.MaterialShadingModel.MSM_UNLIT
    materials['PortVoid']=void
    for key in labels:
        if key.startswith('Port5'):
            labels[key]={'Port5Lining':'PortVoid','Port5Collar':'Port5Dark'}.get(key,'Port5Lamp')
only=set()
profile_lod=json.loads((Path(__file__).resolve().parents[1]/'Design/profile-lod.json').read_text())
body=base[base.index('def mesh('):base.index("u.log('HIGHWATER ART COMPLETE")]
stage=os.environ.get('OT_BAKE_STAGE','')
if stage=='finish5':
    only={k.stem for k in raw.glob('SM_*.json') if not (p/'Mods/Highwater/Content/Works'/(k.stem+'.uasset')).exists() or k.stat().st_mtime_ns>(p/'Mods/Highwater/Content/Works'/(k.stem+'.uasset')).stat().st_mtime_ns}
    u.log('Ports and changed parts: '+str(len(only)))
    if not only:only={'skip'}
    body=body.replace('for icon in sorted','only=set()\nfor icon in sorted')
elif stage in ('subset','parallel-meshes'):
    only=set(os.environ['HIGHWATER_REBAKE'].split(','))
    assert only and only.issubset({'SM_'+tag for tag in labels})
    if stage=='parallel-meshes':
        # Other workers own the remaining meshes. Verify the merged set in
        # pack-profiles before creating the final container.
        body=body[:body.index('for icon in sorted')].replace("sorted(raw.glob('SM_*.json'))","sorted(raw/(name+'.json') for name in only)")
elif stage=='refresh-icons':
    only=set(os.environ['HIGHWATER_REBAKE'].split(','))
    assert only and only.issubset({'SM_'+tag for tag in labels})
    body=body.replace('for icon in sorted','only=set()\nfor icon in sorted')
elif stage=='refresh':
    only=set(os.environ['HIGHWATER_REBAKE'].split(','))
    body=body[:body.index('for icon in sorted')]
elif stage=='meshes':
    body=body[:body.index('for icon in sorted')]
elif stage=='subset-icons':
    only=set(os.environ['HIGHWATER_REBAKE'].split(','))
    body=body[body.index('for icon in sorted'):]
elif stage=='icons-only':
    body=body[body.index('for icon in sorted'):]
elif stage=='icons':
    for tag in labels:
        assert lib.does_asset_exist(dest+'/SM_'+tag),tag
    body=body[body.index('for icon in sorted'):]
exec(body.replace("atlas=json.loads((p/'Charts'/(key+'.uv')).read_text())","atlas=[[a,b,a,b] for a,b in spec['uv']]"))
if 'Port5Lining' in labels:
    # Keep the end cap unlit. Only the inner rim receives incident light.
    fall=shader('M_PortFalloff')
    uv=g.create_material_expression(fall,u.MaterialExpressionTextureCoordinate,-860,0)
    exposure=g.create_material_expression(fall,u.MaterialExpressionComponentMask,-660,0)
    for channel in 'rgba':exposure.set_editor_property(channel,channel=='r')
    assert g.connect_material_expressions(uv,'',exposure,'')
    steel=g.create_material_expression(fall,u.MaterialExpressionConstant3Vector,-650,170)
    steel.set_editor_property('constant',u.LinearColor(.032,.046,.059,1))
    diffuse=g.create_material_expression(fall,u.MaterialExpressionMultiply,-375,0)
    assert g.connect_material_expressions(exposure,'',diffuse,'A')
    assert g.connect_material_expressions(steel,'',diffuse,'B')
    assert g.connect_material_property(diffuse,'',u.MaterialProperty.MP_BASE_COLOR)
    assert g.connect_material_property(exposure,'',u.MaterialProperty.MP_AMBIENT_OCCLUSION)
    for val,prop in [(0,u.MaterialProperty.MP_SPECULAR),(1,u.MaterialProperty.MP_ROUGHNESS)]:
        k=g.create_material_expression(fall,u.MaterialExpressionConstant,-240,220+val*130)
        k.set_editor_property('r',float(val))
        assert g.connect_material_property(k,'',prop)
    g.recompile_material(fall)
    lib.save_loaded_asset(fall,False)
    spec=json.loads((raw/'SM_Port5Lining.json').read_text())
    lining=lib.load_asset(dest+'/SM_Port5Lining')
    geo=u.DynamicMesh()
    for slot in (0,1):
        triangles=[t for t in spec['tri'] if int(max(spec['v'][i][0] for i in t)>44.001)==slot]
        ids=sorted({i for t in triangles for i in t})
        index={v:i for i,v in enumerate(ids)}
        b=u.GeometryScriptSimpleMeshBuffers()
        b.vertices=[u.Vector(*spec['v'][i]) for i in ids]
        b.normals=[u.Vector(*spec['n'][i]) for i in ids]
        b.uv0=[u.Vector2D(*spec['uv'][i]) for i in ids]
        b.triangles=[u.IntVector(*(index[i] for i in t)) for t in triangles]
        u.GeometryScript_MeshEdits.append_buffers_to_mesh(geo,b,slot)
    opts=u.GeometryScriptCopyMeshToAssetOptions()
    opts.enable_recompute_tangents=True
    opts.replace_materials=True
    opts.new_materials=[void,fall]
    u.GeometryScript_AssetUtils.copy_mesh_to_static_mesh(geo,lining,opts,u.GeometryScriptMeshWriteLOD())
    lib.save_loaded_asset(lining,False)
    assert lining.get_material(0)==void and lining.get_material(1)==fall
    u.log('Verified depth falloff')
    u.log('Verified unlit belt lining')
u.log('HIGHWATER ART COMPLETE')
