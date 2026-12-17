import test from 'node:test'
import assert from 'node:assert/strict'
import {classify} from './hands.js'
function pose(fingers,pinch){
 const p=Array.from({length:21},()=>({x:.5,y:.85}))
 for(let i=0;i<4;i++){
 const x=.35+i*.15,j=i*4+5
 p[j]={x,y:.53};p[j+1]={x,y:.4}
 p[j+3]={x,y:fingers[i]?.17:.59}
 }
 p[4]=pinch?{x:.37,y:.58}:{x:.12,y:.56}
 return p
}
for(const [expected,fingers,pinch] of [['open',[1,1,1,1]],['ok',[0,1,1,1],true],['fist',[0,0,0,0],true],['wait',[1,1,0,0]]]){
 test(expected+' across different palm orientations',()=>{
 for(const angle of [0,.8,2,3.14]){
 const pts=pose(fingers,pinch).map(({x,y})=>({x:(x*Math.cos(angle)-y*Math.sin(angle))*.75,y:x*Math.sin(angle)+y*Math.cos(angle)}))
 assert.equal(classify(pts,4/3),expected)
 }
 })
}
