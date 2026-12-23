import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const adapter=readFileSync(new URL('../engine/adapter.js',import.meta.url),'utf8');
test('initialization pauses; running and paused restart both resume, reset state, cancel speech and reject disposed engines',()=>{
 const events=[], context=vm.createContext({window:{},events,clearTimeout(){},cancelAnimationFrame(){}});
 vm.runInContext(`let running=false,paused=false,score=0,lives=3,round=1,roundDone=0,soundOn=true,targetLang='es-ES',keys={},raf;
 function resize(){} function startGame(pairs,language){running=true;paused=false;score=0;lives=3;round=1;roundDone=0;targetLang=language;return true;}
 function togglePause(){paused=!paused;} function clearHeldControls(){}
 `+adapter,context);
 const api=context.window.BTJumper;api.subscribe(e=>events.push(e));
 const fixture={pairs:Array.from({length:6},(_,i)=>['a'+i,'b'+i]),language:'es-ES'};
 assert.equal(api.initialize(fixture),true);assert.equal(api.state().status,'paused');
 assert.equal(api.resume(),true);
 for (const paused of [false,true]) {
   if(paused)assert.equal(api.pause(),true);
   vm.runInContext('score=9;round=3;roundDone=4',context);
   const count=events.length;assert.equal(api.restart(),true);
   assert.equal(api.state().status,'running'); assert.equal(api.state().round,1);
   assert.equal(api.state().score,0); assert.equal(api.state().done,0);
   assert.ok(events.slice(count).some(x=>x.type.endsWith('CANCEL_SPEECH')));
   assert.ok(events.slice(count).some(x=>x.status==='running'));
 }
 api.dispose();assert.equal(api.restart(),false);
});
