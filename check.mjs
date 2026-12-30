import {plans,layout} from './pack.mjs'
import assert from 'node:assert/strict'
const q={p:true,base:true,load:true,W:1000,D:1000,H:1600,t:100,b:0,w:200,d:200,h:750,m:10000,g:0}
assert.equal(plans(q)[0].total,49)
assert.equal(plans({...q,m:9999})[0].total,50)
assert.equal(plans({...q,t:101})[0].total,25)
assert.equal(plans({...q,w:600,d:400})[0].size,4)
for(let i=0;i<500;i++){
 let a={...q,w:100+i%27*22,d:130+i%31*17,g:i%9}
 for(let plan of plans(a)){
 const boxes=layout(plan,a)
 assert.equal(boxes.length,plan.size)
 for(let [j,c] of boxes.entries()){
 assert(c.x>=0&&c.z>=0&&c.x+c.w<=a.W&&c.z+c.d<=a.D)
 for(let e of boxes.slice(j+1))assert(c.x+c.w+a.g<=e.x||e.x+e.w+a.g<=c.x||c.z+c.d+a.g<=e.z||e.z+e.d+a.g<=c.z)
 }
 }
}
console.log('ok')
