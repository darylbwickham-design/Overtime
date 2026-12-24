from pathlib import Path
s=(Path(__file__).parent/'Rift/concepts/ue/materials.py').read_text()
s=s.replace('"/Game/Lance"','"/Highwater/Works"').replace('build("M_Base", False)','')
s=s.replace('    if moving:\n        default', '''    swatches = {f"Tint{i}":node(u.MaterialExpressionScalarParameter, -1350, -1250-i*122, parameter_name=f"Swatch{i}", default_value=-1.) for i in range(6)}
    yaw = node(u.MaterialExpressionScalarParameter,-1582,234,parameter_name="Yaw",default_value=0.)
    if moving:
        default''')
s=s.replace('connect(offset, "WORLD_POSITION_OFFSET")','''def rotated(src,y):
            return formula("Platform heading",-240,y,3,"float c=cos(Angle),s=sin(Angle); return float3(c*V.x-s*V.y,s*V.x+c*V.y,V.z);", Angle=yaw,V=src)
        connect(rotated(offset,229), "WORLD_POSITION_OFFSET")''').replace('connect(normal, "NORMAL")','connect(rotated(normal,678), "NORMAL")')
s=s.replace('RestXYZ=rest)','RestXYZ=rest, **swatches)').replace('float speck =','''if (Tint0>=0 && (id==5 || id==17)) return float3(Tint0,Tint1,Tint2)*(1.+.04*Grain.x);
if (Tint3>=0 && id==3) return float3(Tint3,Tint4,Tint5)*(1.+.04*Grain.x);
float speck =''')
s=s.replace('float3(13.0,3.9,.21)', 'lerp(float3(9.,1.2,.035),float3(35.,19.,5.),smoothstep(-45.,24.,LocalPoint.z))')
s=s.replace('.78 + .74 * edgeHot','.61 + 1.4 * edgeHot + .75*pow(saturate(cos(LocalPoint.y*.39-ChargeLevel*3.)),5.)')
# Drive travelling pulses on the GPU even when the assembly is parked.
s=s.replace('Clearance=field_coords, LocalPoint=rest)', 'Clearance=field_coords, LocalPoint=rest, Clock=node(u.MaterialExpressionTime,-740,117))')
s=s.replace('LocalPoint.y*.39-ChargeLevel*3.', 'LocalPoint.y*.137+Clock*6.9+LocalPoint.x*.023')
s=s.replace('float packet =', 'charge *= (.92+.08*sin(Clock*4.2+Clearance.z*.14)); float packet =')
s=s.replace('float3(9.,1.2,.035)', 'float3(6.,.68,.012)').replace('LocalPoint.z))','LocalPoint.z))')
exec(compile(s,'LanceMaterial','exec'))
u.log('HIGHWATER ART COMPLETE')
