import json,numpy as np,os
R='/home/claude/build/bill/ref/omf/public/models/'
A=json.load(open(R+'atlas.json'))['parts'];cat=[f for f in os.listdir(R+'high-resolution') if f.endswith('.json')]
H=json.load(open(R+'high-resolution/'+cat[0])) if cat else {}
Hp={p['id']:p for p in (H['parts'] if isinstance(H,dict) else H)}
def geo(p,buf):
    P=np.frombuffer(buf,np.float32,p['vertexCount']*3,p['positions']).reshape(-1,3);it=np.uint32 if p.get('indexType','u32') in('u32','uint32') else np.uint16
    return P.copy(),np.frombuffer(buf,it,p['indexCount'],p['indices']).reshape(-1,3).copy()
B=open(R+'omf.bin','rb').read()
def get(id):
    if id in Hp:p=Hp[id];return geo(p,open(R+'high-resolution/'+id+'.bin','rb').read())
    return geo(next(p for p in A if p['id']==id),B)
