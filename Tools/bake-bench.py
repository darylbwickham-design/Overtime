"""Shared workshop enamel. Executed in the Outpost shader bake context."""
exec(source[:source.index("labels=json")])
name='M_BenchPaint'
mat=lib.load_asset(dest+'/'+name) if lib.does_asset_exist(dest+'/'+name) else tools.create_asset(name,dest,u.Material,u.MaterialFactoryNew())
g.delete_all_material_expressions(mat)
uv=create(u.MaterialExpressionTextureCoordinate)
inputs={f'C{k}':create(u.MaterialExpressionScalarParameter,parameter_name=f'Swatch{k}',default_value=-1.) for k in range(6)}
# One solid colour for each manufactured part, including all bevels.
tile='int idx=(int)floor(Coord.x*8.)+8*(int)floor(Coord.y*8.);\n'
rgb=tile+"""if(C0>=0 && idx==6)return float3(C0,C1,C2);
if(C0>=0 && idx==5)return float3(C3,C4,C5);
"""
for k,row in enumerate(json.loads((p/'bench.json').read_text())):
    rgb+=f"if(idx=={k})return float3("+','.join('%.5f'%v for v in row)+');\n'
formula(rgb+'return 0;',ot.CMOT_FLOAT3,'BASE_COLOR',Coord=uv,**inputs)
formula(tile+'return (idx==3||idx==4||idx==10||idx==11)?.79:((idx==2||idx==1)?.42:.12);',ot.CMOT_FLOAT1,'METALLIC',Coord=uv)
formula(tile+'return (idx==4||idx==3)?.32:((idx==5||idx==6)?.39:.54);',ot.CMOT_FLOAT1,'ROUGHNESS',Coord=uv)
formula(tile+'if(idx==13)return float3(.1,1.55,1.75);if(idx==14)return float3(2.,.35,.06);return 0;',ot.CMOT_FLOAT3,'EMISSIVE_COLOR',Coord=uv)
g.recompile_material(mat)
lib.save_loaded_asset(mat,False)
labels={f.stem[3:]:'bench' for f in raw.glob('SM_*.json')}
materials={'bench':mat}
only={'SM_'+k for k in ['BenchPress','BenchCrusher','BenchFurnace','FieldDrill','GridDrill','FieldAuger']}
body=source[source.index('def mesh('):].replace("atlas=json.loads((p/'Charts'/(key+'.uv')).read_text())","atlas=[[a,b,a,b] for a,b in spec['uv']]")
body=body.replace("sorted(raw.glob('SM_*.json'))","sorted(raw/(n+'.json') for n in only)").replace("if f.stem.startswith('SM_Field') and f.stem in","if f.stem in only or f.stem in")
exec(body)
assets=sorted(only|{'I_'+name[3:] for name in only if name!='SM_FieldAuger'}|{'M_OutpostTravel','M_OutpostPaint','M_BenchPaint'})
assert all(lib.does_asset_exist(dest+'/'+asset) for asset in assets)
(p/'meshes.json').write_text(json.dumps(assets))
