import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('API success uses returned basic data, preserves balance and deduplicates requests',async()=>{
 const original=globalThis.fetch;let calls=0;
 try {globalThis.fetch=async url=>{calls++;const id=Number(String(url).split('/').pop());const d=JSON.parse(await readFile(new URL(`../data/${id}.json`,import.meta.url)));d.height=999;return {ok:true,json:async()=>d}};
 const {roster,loadPokemon,dataStatus}=await import('../src/data.js?success');
 await Promise.all([loadPokemon(),loadPokemon()]);assert.equal(calls,8);assert.equal(dataStatus.live,8);assert.equal(dataStatus.cached,0);assert.equal(roster[0].api.height,999);assert.equal(roster[0].hp,230);
 }finally{globalThis.fetch=original}
});
test('API failure uses official local cache',async()=>{
 const original=globalThis.fetch;let remote=0,local=0;
 try {globalThis.fetch=async url=>{if(String(url).startsWith('https:')){remote++;throw Error('offline')}local++;return {ok:true,json:async()=>JSON.parse(await readFile(url))}};
 const {loadPokemon,dataStatus,roster}=await import('../src/data.js?failure');await loadPokemon();assert.equal(remote,8);assert.equal(local,8);assert.equal(dataStatus.cached,8);assert.equal(dataStatus.live,0);assert.equal(roster[0].api.id,25);
 }finally{globalThis.fetch=original}
});
