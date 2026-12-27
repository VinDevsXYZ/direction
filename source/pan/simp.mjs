// thin the mesh out without losing its shape: every point kept is an original one, with its own normal
import {MeshoptSimplifier as S} from '/home/claude/build/t/node_modules/meshoptimizer/meshopt_simplifier.js';import fs from 'fs';await S.ready;
const [base,tgt,err]=[process.argv[2],+process.argv[3],+process.argv[4]];const rd=f=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const v=new Float32Array(rd(base+'.v')),n=new Float32Array(rd(base+'.n')),f=new Uint32Array(rd(base+'.f'));
const [r,e]=S.simplifyWithAttributes(f,v,3,n,3,[.35,.35,.35],null,tgt*3,err,['ErrorAbsolute']);fs.writeFileSync(base+'.o',Buffer.from(r.buffer,r.byteOffset,r.byteLength));console.log(f.length/3,'->',r.length/3,'err',e.toFixed(3));
