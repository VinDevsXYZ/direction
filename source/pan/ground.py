# the shadow on the table again, this time with the display on the scale
exec(open('/home/claude/build/pan/bake.py').read().split("out={};t0=time.time()")[0].replace("K=sys.argv[1]","K='x'"))
S.cycles.samples=500
rbox('b',(0,-.0,.036),(.52,.40,.052),.012,body);o=rbox('d',(0,-.226,.038),(.250,.030,.072),.010,body);o.rotation_euler=(-.62,0,0)
for K in ('plastic','alu','steel'):
    for q in MATS:MATS[q]=((.02,)*3 if q=='body' else (.6,)*3,.6,0)
    r=pan(K,Z+(.005 if K!='steel' else -.004))
    for o in r:o.location.x=.018
    bake(g,'IMAGE_TEXTURES');np.save(f'out/{K}_g.npy',px(gi))
    for o in r:D.objects.remove(o)
    print('G',K,flush=True)
