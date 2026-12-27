import {MeshoptEncoder as E} from '/home/claude/build/t/node_modules/meshoptimizer/meshopt_encoder.js';import fs from 'fs';await E.ready;
const [n,s,m]=process.argv.slice(2).map(Number);let v=new Uint8Array(fs.readFileSync('out/v.raw')),i=new Uint32Array(new Uint8Array(fs.readFileSync('out/i.raw')).buffer);
const [r,u]=E.reorderMesh(i,true,true);const w=new Uint8Array(u*s);for(let k=0;k<n;k++)if(r[k]!==0xffffffff)w.set(v.subarray(k*s,k*s+s),r[k]*s);
const a=E.encodeVertexBuffer(w,u,s),b=E.encodeIndexBuffer(new Uint8Array(i.buffer),m,4);fs.writeFileSync('out/enc.bin',Buffer.concat([a,b]));console.log(JSON.stringify({n:u,s,m,a:a.length,b:b.length}));
