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
    sm.set_editor_property('texture',tex('T_701'+key,kind,kind==c.TC_BC7))
    sm.set_editor_property('sampler_type',sampler)
    return sm
mat=shader('M_HWDrawnBars')
for key,kind,mode,y,fields in [('finish',c.TC_BC7,s.SAMPLERTYPE_COLOR,0,[('RGB','BASE_COLOR')]),('normal',c.TC_NORMALMAP,s.SAMPLERTYPE_NORMAL,300,[('RGB','NORMAL')]),('surface',c.TC_MASKS,s.SAMPLERTYPE_MASKS,600,[('G','METALLIC'),('B','ROUGHNESS')])]:
    sm=sample(mat,key,kind,mode,y)
    for pin,prop in fields:assert g.connect_material_property(sm,pin,getattr(u.MaterialProperty,'MP_'+prop))
g.recompile_material(mat)
lib.save_loaded_asset(mat)
labels={'P_DrawnBars':'bars'}
materials={'bars':mat}
only=set()
exec(base[base.index('def mesh('):base.index("u.log('HIGHWATER ART COMPLETE")].replace("atlas=json.loads((p/'Charts'/(key+'.uv')).read_text())","atlas=[[a,b,a,b] for a,b in spec['uv']]"))
mat=shader('M_HWStrata')
sm=sample(mat,'vein',c.TC_MASKS,s.SAMPLERTYPE_MASKS,400)
blend=g.create_material_expression(mat,u.MaterialExpressionLinearInterpolate,-230,0)
for name,pin,y in [('Rock','A',-240),('Vein','B',0)]:
    v=g.create_material_expression(mat,u.MaterialExpressionVectorParameter,-600,y)
    v.set_editor_property('parameter_name',name)
    assert g.connect_material_expressions(v,'',blend,pin)
assert g.connect_material_expressions(sm,'R',blend,'Alpha')
assert g.connect_material_property(blend,'',u.MaterialProperty.MP_BASE_COLOR)
v=g.create_material_expression(mat,u.MaterialExpressionConstant,-230,320)
v.set_editor_property('r',.81)
assert g.connect_material_property(v,'',u.MaterialProperty.MP_ROUGHNESS)
g.recompile_material(mat)
lib.save_loaded_asset(mat)
u.log('HIGHWATER ART COMPLETE')
