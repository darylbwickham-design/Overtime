from pathlib import Path
base=Path(__file__).with_name('bake.py').read_text()
exec(base[:base.index("labels=json")].replace("('.png' if name.startswith('I_') else '.tga')","'.png'"))
def shader(name):
    mat=lib.load_asset(dest+'/'+name) if lib.does_asset_exist(dest+'/'+name) else tools.create_asset(name,dest,u.Material,u.MaterialFactoryNew())
    mat.set_editor_property('used_with_instanced_static_meshes',True)
    g.delete_all_material_expressions(mat)
    return mat
def sample(mat,key,kind,sampler,y):
    sm=g.create_material_expression(mat,u.MaterialExpressionTextureSample,-600,y)
    sm.set_editor_property('texture',tex('T_DP'+key,kind,kind==c.TC_BC7))
    sm.set_editor_property('sampler_type',sampler)
    return sm
mat=shader('M_DPStock')
for key,kind,mode,y,fields in [('finish',c.TC_BC7,s.SAMPLERTYPE_COLOR,0,[('RGB','BASE_COLOR')]),('normal',c.TC_NORMALMAP,s.SAMPLERTYPE_NORMAL,300,[('RGB','NORMAL')]),('surface',c.TC_MASKS,s.SAMPLERTYPE_MASKS,600,[('G','METALLIC'),('B','ROUGHNESS')])]:
    sm=sample(mat,key,kind,mode,y)
    for pin,prop in fields:assert g.connect_material_property(sm,pin,getattr(u.MaterialProperty,'MP_'+prop))
g.recompile_material(mat)
lib.save_loaded_asset(mat)
labels={f.stem[3:]:'bars' for f in raw.glob('SM_*.json')}
fluid=shader('M_DPFluid')
tint=g.create_material_expression(fluid,u.MaterialExpressionVectorParameter,-430,-150)
tint.set_editor_property('parameter_name','ProcessColour')
tint.set_editor_property('default_value',u.LinearColor(0.04,0.35,0.44,1.0))
assert g.connect_material_property(tint,'',u.MaterialProperty.MP_BASE_COLOR)
gloss=g.create_material_expression(fluid,u.MaterialExpressionConstant,-430,100)
gloss.set_editor_property('r',0.21)
assert g.connect_material_property(gloss,'',u.MaterialProperty.MP_ROUGHNESS)
g.recompile_material(fluid)
lib.save_loaded_asset(fluid)
for k in labels:
    if k.startswith('Sight'): labels[k]='liquid'
materials={'bars':mat,'liquid':fluid}
only=set(filter(None,os.environ.get('HIGHWATER_REBAKE','').split(',')))
profile_lod=json.loads((Path(__file__).resolve().parents[1]/'Design/motion-lod.json').read_text())
exec(base[base.index('def mesh('):base.index("u.log('HIGHWATER ART COMPLETE")].replace("atlas=json.loads((p/'Charts'/(key+'.uv')).read_text())","atlas=[[a,b,a,b] for a,b in spec['uv']]"))
u.log('HIGHWATER ART COMPLETE')
