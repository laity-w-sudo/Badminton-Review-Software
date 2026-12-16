import test from 'node:test'
import assert from 'node:assert/strict'
import {courtMap,defaultCorners,flight,angle,splitRallies,shuttleTracks,keyPlayer,frameSignals,buildRally,dist} from '../docs/engine.mjs'
import {demo} from '../docs/coach.mjs'
test('projected court corners have correct metre coordinates',()=>{
 const fn=courtMap(defaultCorners)
 defaultCorners.forEach((p,i)=>assert.ok(dist(fn(p),[[0,0],[6.1,0],[6.1,13.4],[0,13.4]][i])<1e-5))
 assert.throws(()=>courtMap([[1,1],[1,1],[1,1],[1,1]]))
})
test('angle respects native aspect',()=>assert.equal(angle([0,0],[.5,.5],[1,0],1),90))
test('flight reaches the prescribed end position and height',()=>{
 const s={a:[1,2],b:[4,12],h:2,z:0,from:1,to:2}
 assert.equal(flight(s,1).h,2)
 assert.ok(dist(flight(s,2).p,s.b)<1e-8)
 assert.ok(flight(s,2).h<1e-8)
 assert.ok(flight(s,1).v>flight(s,2).v)
})
test('no activity does not create an inferred shot or winner',()=>{
 let frames=Array.from({length:40},(_,i)=>({motion:0,t:i/10,spots:[]}))
 assert.deepEqual(splitRallies(frames,[],false),[])
 const cfg={swing:false,names:['A','B']}
 const r=buildRally(frames,[],0,3,cfg)
 assert.deepEqual(r.shots,[]);assert.equal(keyPlayer(r,cfg),null)
})
test('quiet interval splits two candidate rallies',()=>{
 let rows=Array.from({length:80},(_,i)=>({t:i/10,motion:i<20||i>62?.025:0}))
 assert.equal(splitRallies(rows,[],false).length,2)
})
test('tracks a small bright object across frames',()=>{
 let prev,rows=[]
 for(let i=0;i<13;i++){
  const data=new Uint8ClampedArray(180*110*4)
  for(let y=50;y<53;y++)for(let x=0;x<3;x++)data.fill(250,(180*y+x+10+i*7)*4,(180*y+x+11+i*7)*4)
  const r=frameSignals(data,prev,180,110);prev=r.g
  rows.push({t:i/15,spots:r.spots})
 }
 assert.equal(shuttleTracks(rows)[0].length,12)
})
test('rally corrections override candidates and preserve reasons',()=>{
 const {rallies,cfg}=demo()
 for(const r of rallies){assert.ok(keyPlayer(r,cfg).reason);assert.equal(keyPlayer(r,cfg).confirmed,true)}
})
