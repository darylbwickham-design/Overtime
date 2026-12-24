"""Unreal 5.6 headless Geometry Script build of the original Highwater meshes."""
import json,os
from pathlib import Path
import unreal as u
p=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
raw=p/'Raw'
dest='/Highwater/Works'
lib=u.EditorAssetLibrary
lib.make_directory(dest)
tools=u.AssetToolsHelpers.get_asset_tools()
u.AssetRegistryHelpers.get_asset_registry().scan_paths_synchronous([dest],True)
def tex(name,kind,srgb):
    task=u.AssetImportTask()
    for k,v in dict(filename=str(raw/(name+('.png' if name.startswith('I_') else '.tga'))),destination_path=dest,destination_name=name,automated=True,replace_existing=True,save=True).items():
        task.set_editor_property(k,v)
    tools.import_asset_tasks([task])
    obj=lib.load_asset(dest+'/'+name)
    obj.set_editor_property('compression_settings',kind)
    obj.set_editor_property('srgb',srgb)
    if name.startswith('I_'):
        obj.set_editor_property('lod_group',u.TextureGroup.TEXTUREGROUP_UI)
    lib.save_loaded_asset(obj)
    return obj
c,s=u.TextureCompressionSettings,u.MaterialSamplerType
g=u.MaterialEditingLibrary
labels=json.loads((raw/'materials.json').read_text())
tags=sorted(set(labels.values()))
def node(mat,typ,x,y):
    return g.create_material_expression(mat,typ,x,y)
def connect(a,pin,b,target):
    assert g.connect_material_expressions(a,pin,b,target), (a.get_name(),pin,target)
def finish_material(sheet):
    ident='M_Highwater'
    mat=lib.load_asset(dest+'/'+ident) if lib.does_asset_exist(dest+'/'+ident) else tools.create_asset(ident,dest,u.Material,u.MaterialFactoryNew())
    mat.set_editor_property('used_with_instanced_static_meshes',True)
    g.delete_all_material_expressions(mat)
    samples={}
    for y,(key,sampler) in enumerate([('Finish',s.SAMPLERTYPE_COLOR),('Normal',s.SAMPLERTYPE_NORMAL),('Surface',s.SAMPLERTYPE_LINEAR_COLOR)]):
        sm=node(mat,u.MaterialExpressionTextureSampleParameter2D,-820,310*y)
        sm.set_editor_property('texture',sheet[key])
        sm.set_editor_property('sampler_type',sampler)
        sm.set_editor_property('parameter_name',key)
        samples[key]=sm
    micro=node(mat,u.MaterialExpressionTextureSample,-850,1010)
    micro.set_editor_property('texture',tex('T_HWGrain',c.TC_MASKS,False))
    micro.set_editor_property('sampler_type',s.SAMPLERTYPE_MASKS)
    coord=node(mat,u.MaterialExpressionTextureCoordinate,-1130,1040)
    coord.set_editor_property('coordinate_index',1)
    connect(coord,'',micro,'UVs')
    def variation(src,pin,detail,amount,y):
        bias=node(mat,u.MaterialExpressionSubtract,-535,y)
        bias.set_editor_property('const_b',.5)
        connect(micro,detail,bias,'A')
        amp=node(mat,u.MaterialExpressionMultiply,-335,y)
        amp.set_editor_property('const_b',amount)
        connect(bias,'',amp,'A')
        value=node(mat,u.MaterialExpressionAdd,-102,y)
        connect(amp,'',value,'A')
        connect(src,pin,value,'B')
        return value
    rgb=variation(samples['Finish'],'RGB','R',.017,-50)
    rough=variation(samples['Surface'],'B','G',.15,411)
    for src,pin,prop in [(rgb,'','BASE_COLOR'),(samples['Normal'],'RGB','NORMAL'),(samples['Surface'],'G','METALLIC'),(rough,'','ROUGHNESS')]:
        assert g.connect_material_property(src,pin,getattr(u.MaterialProperty,'MP_'+prop))
    light=g.create_material_expression(mat,u.MaterialExpressionMultiply,-190,830)
    assert g.connect_material_expressions(samples['Finish'],'RGB',light,'A')
    assert g.connect_material_expressions(samples['Surface'],'R',light,'B')
    amp=g.create_material_expression(mat,u.MaterialExpressionMultiply,25,810)
    amp.set_editor_property('const_b',2.7)
    assert g.connect_material_expressions(light,'',amp,'A')
    pulse=g.create_material_expression(mat,u.MaterialExpressionScalarParameter,30,977)
    pulse.set_editor_property('parameter_name','ThermalResponse')
    pulse.set_editor_property('use_custom_primitive_data',True)
    pulse.set_editor_property('primitive_data_index',14)
    bias=g.create_material_expression(mat,u.MaterialExpressionAdd,244,965)
    bias.set_editor_property('const_b',1.0)
    assert g.connect_material_expressions(pulse,'',bias,'A')
    flux=g.create_material_expression(mat,u.MaterialExpressionMultiply,443,814)
    assert g.connect_material_expressions(bias,'',flux,'A')
    assert g.connect_material_expressions(amp,'',flux,'B')
    assert g.connect_material_property(flux,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
    g.recompile_material(mat)
    lib.save_loaded_asset(mat)
    return mat
def loadset(tag):
    return {k:tex('T_HW'+tag+k,kind,srgb) for k,kind,srgb in [
       ('Finish',c.TC_BC7,True),('Normal',c.TC_NORMALMAP,False),('Surface',c.TC_BC7,False)]}
only=set(filter(None,os.environ.get("HIGHWATER_REBAKE","").split(",")))
mat=lib.load_asset(dest+'/M_Highwater') if only else finish_material(loadset('Breaker'))
materials={'Breaker':mat}
new_tags=set(json.loads((p/'refresh.json').read_text())['tags']) if only and (p/'refresh.json').exists() else set()
if 'Breaker' in new_tags: loadset('Breaker')
for tag in tags:
    if tag=='Breaker': continue
    ident='MI_HW'+tag
    if only and tag not in new_tags:
        materials[tag]=lib.load_asset(dest+'/'+ident)
        assert materials[tag],ident
        continue
    instance=lib.load_asset(dest+'/'+ident) if lib.does_asset_exist(dest+'/'+ident) else tools.create_asset(ident,dest,u.MaterialInstanceConstant,u.MaterialInstanceConstantFactoryNew())
    g.set_material_instance_parent(instance,mat)
    for key,img in loadset(tag).items():
        # The engine fork always returns false here. Check the actual binding.
        g.set_material_instance_texture_parameter_value(instance,key,img)
        bound=g.get_material_instance_texture_parameter_value(instance,key)
        assert bound and bound.get_path_name()==img.get_path_name(),(tag,key)
    g.update_material_instance(instance)
    lib.save_loaded_asset(instance)
    materials[tag]=instance
    u.log('HW coating '+tag)
def mesh(v,t,n=None,uv=None):
    b=u.GeometryScriptSimpleMeshBuffers()
    b.vertices=[u.Vector(*q) for q in v]
    b.triangles=[u.IntVector(*q) for q in t]
    if n:b.normals=[u.Vector(*q) for q in n]
    if uv:
        b.uv0=[u.Vector2D(x,y) for x,y,_,_ in uv]
        b.uv1=[u.Vector2D(s,t) for _,_,s,t in uv]
    m=u.DynamicMesh()
    u.GeometryScript_MeshEdits.append_buffers_to_mesh(m,b)
    return m
editor=u.get_editor_subsystem(u.StaticMeshEditorSubsystem) or u.get_default_object(u.StaticMeshEditorSubsystem)
for f in sorted(raw.glob('SM_*.json')):
    if only and f.stem not in only:
        assert lib.does_asset_exist(dest+'/'+f.stem), f.stem
        continue
    spec=json.loads(f.read_text())
    key=f.stem[3:]
    atlas=json.loads((p/'Charts'/(key+'.uv')).read_text())
    assert len(atlas)==len(spec['v'])
    m=mesh(spec['v'],spec['tri'],spec['n'],atlas)
    a=dest+'/'+f.stem
    if lib.does_asset_exist(a):
        obj=lib.load_asset(a)
        o=u.GeometryScriptCopyMeshToAssetOptions()
        o.enable_recompute_tangents=True
        u.GeometryScript_AssetUtils.copy_mesh_to_static_mesh(m,obj,o,u.GeometryScriptMeshWriteLOD())
    else:
        o=u.GeometryScriptCreateNewStaticMeshAssetOptions()
        o.enable_collision=False
        o.enable_recompute_tangents=True
        obj=u.GeometryScript_NewAssetUtils.create_new_static_mesh_asset_from_mesh(m,a,o)[0]
    obj.set_material(0,materials[labels[key]])
    if len(spec['tri'])>=360:
        small=f.stem.startswith(('SM_P_','SM_Drive_Mixer_', 'SM_Drive_Washdeck_', 'SM_Drive_Rollstand_', 'SM_Drive_Cylindermill_', 'SM_Drive_Alloypot_', 'SM_Drive_Gantry_'))
        levels=[(1,1),(.54,.071 if small else .28),(.24,.025 if small else .105)]
        if len(spec['tri'])>5000: levels.append((.08,.010 if small else .045))
        if f.stem in globals().get('profile_lod',{}):
            # Thin pieces on belts can flare outside the authored silhouette
            # when reduced to 24%. Keep the last stable level on these parts.
            limit=profile_lod[f.stem]
            levels=[(1,1)]+([(limit,.071)] if limit<1 else [])
        if f.stem.startswith('SM_Field') and f.stem in ('SM_FieldCrusher','SM_FieldPress','SM_FieldFurnace','SM_FieldMotor'):
            levels=[(1,1),(.72,.14),(.32,.06),(.1,.023)]
        lod=u.StaticMeshReductionOptions(False,[u.StaticMeshReductionSettings(r,s) for r,s in levels])
        editor.set_lods(obj,lod)
        assert editor.get_lod_count(obj)==len(levels),f.stem
        u.log('HW distance tiers '+f.stem)
    # Static scene bodies use their actual outer surface. Do not turn the
    # artist's ladder test envelopes into solid walls across the port bay.
    if spec['hull'] is not None or key=='Outcrop':
        body=obj.get_editor_property('body_setup')
        if not body:
            editor.add_simple_collisions(obj,u.ScriptingCollisionShapeType.BOX)
            body=obj.get_editor_property('body_setup')
        body.set_editor_property('collision_trace_flag',u.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
        body.set_editor_property('double_sided_geometry',True)
        obj.set_editor_property('lod_for_collision',0)
        assert body.get_editor_property('collision_trace_flag')==u.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE
        u.log('HW static surface '+key)
    lib.save_loaded_asset(obj,False)
    u.log('HW geometry '+f.stem)
for icon in sorted(raw.glob('I_*.png')):
    if not only or 'SM_'+icon.stem[2:] in only:
        tex(icon.stem,c.TC_EDITOR_ICON,True)
u.log('HIGHWATER ART COMPLETE')
