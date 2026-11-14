import test from 'node:test';import assert from 'node:assert/strict';import {Battle} from '../src/battle.js';
const deck=[25,1,4,7,133];
test('cost, cooldown and invalid summons',()=>{const b=new Battle(deck);assert.equal(b.summon(94),false);assert.equal(b.summon(25),true);assert.equal(b.energy,140);assert.equal(b.summon(25),false);for(let i=0;i<50;i++)b.update(.1);assert.equal(b.summon(25),true)});
test('pause freezes battle and prevents summons',()=>{const b=new Battle(deck);b.paused=true;b.update(.1);assert.equal(b.time,0);assert.equal(b.summon(25),false)});
test('idle battle ends in defeat',()=>{const b=new Battle(deck);for(let i=0;i<10000&&!b.result;i++)b.update(.1);assert.equal(b.result,'defeat');assert.equal(b.bases[0],0);assert.equal(b.summon(25),false)});
test('active strategy moves, attacks, kills and wins',()=>{const b=new Battle(deck);for(let i=0;i<10000&&!b.result;i++){for(const id of [7,25,4,1,133])b.summon(id);b.update(.1)}assert.equal(b.result,'victory');assert.ok(b.kills>0);assert.equal(b.bases[1],0)});
test('energy is capped and completed battles freeze',()=>{const b=new Battle(deck);b.spawnTime=9999;for(let i=0;i<300;i++)b.update(.1);assert.equal(b.energy,999);b.result='victory';const t=b.time;b.update(.1);assert.equal(b.time,t)});
