# single spoiled fruit for the heap, and the wooden tables
import sys
exec(open('avo.py').read())
import mathutils
if what=='heap':
    lights();c=D.cameras.new('c');c.type='ORTHO';c.ortho_scale=.112;o=link(D.objects.new('c',c));S.camera=o;o.location=(0,-2,.25);o.rotation_euler=Vector((0,-2,.25)).to_track_quat('Z','Y').to_euler();VW=VH=1
    q=random.Random(3)
    for k in range(8):
        for a,b in F.values():D.objects.remove(a);D.objects.remove(b)
        F.clear();F[0]=fruit(k,3,Vector((0,0,0)),Matrix.Rotation(math.pi/2,4,'Y')@Matrix.Rotation(k*.8+q.uniform(-.3,.3),4,'Z')@Matrix.Rotation(q.uniform(-.3,.3),4,'X'),1);render(f'heap{k}')
else:
    # planks, legs hidden under them. 'tall' holds three cartons front to back, 'wide' side by side
    lights();tall=what=='tall';w,d=(.50,1.10) if tall else (1.46,.39)
    m=mat('wood',(.42,.27,.15),.55);t,N,L=nodes(m);g=N.new('ShaderNodeNewGeometry');oi=N.new('ShaderNodeObjectInfo');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.2,26,26);L(g.outputs['Position'],mp.inputs[0]);cb=N.new('ShaderNodeCombineXYZ');mu=N.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=40;L(oi.outputs['Random'],mu.inputs[0]);L(mu.outputs[0],cb.inputs[0]);L(mu.outputs[0],cb.inputs[1]);L(cb.outputs[0],mp.inputs['Location'])
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=3;n.inputs['Detail'].default_value=9;n.inputs['Distortion'].default_value=1.1;L(mp.outputs[0],n.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.32;r.color_ramp.elements[0].color=(.20,.105,.050,1);r.color_ramp.elements[1].position=.70;r.color_ramp.elements[1].color=(.50,.335,.19,1);L(n.outputs[0],r.inputs[0])
    hv=N.new('ShaderNodeHueSaturation');ra=N.new('ShaderNodeMapRange');ra.inputs[3].default_value=.78;ra.inputs[4].default_value=1.18;L(oi.outputs['Random'],ra.inputs[0]);L(ra.outputs[0],hv.inputs['Value']);L(r.outputs[0],hv.inputs['Color']);L(hv.outputs[0],N['Principled BSDF'].inputs['Base Color']);b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.22;b.inputs['Distance'].default_value=.0012;L(n.outputs[0],b.inputs['Height']);L(b.outputs[0],N['Principled BSDF'].inputs['Normal'])
    k=round(d/.092);pd=d/k
    for i in range(k):
        y=-d/2+pd*(i+.5);o=bx(-w/2+rnd.uniform(0,.004),w/2-rnd.uniform(0,.004),y-pd/2+.0022,y+pd/2-.0022,-.022,rnd.uniform(-.0006,.0006),m,.003)
        for x in(-w/2+.03,w/2-.03):
            for z in(-.02,.02):bpy.ops.mesh.primitive_uv_sphere_add(radius=.0032,location=(x,y+z,.0008),segments=16,ring_count=8);bpy.context.object.scale=(1,1,.35);bpy.context.object.data.materials.append(mat('nail',(.10,.10,.105),.35))
    bx(-w/2,w/2,-d/2-.018,-d/2-.0003,-.075,.002,m,.003)
    bpy.ops.mesh.primitive_plane_add(size=6,location=(0,0,-.30));bpy.context.object.is_shadow_catcher=True
    c=D.cameras.new('c');c.type='ORTHO';VW=w+.16;VH=d*math.sin(TILT)+.10+.10;c.ortho_scale=max(VW,VH) ;o=link(D.objects.new('c',c));S.camera=o;e=Vector((0,-math.cos(TILT),math.sin(TILT)));o.location=Vector((0,-.01,-.03))+e*2;o.rotation_euler=e.to_track_quat('Z','Y').to_euler();print('SIZE',VW,VH);render(f'table_{what}')
