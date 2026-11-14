export const roster=[
{id:25,name:'피카츄',type:'전기',color:'#f4c84c',role:'원거리',cost:160,cooldown:4,hp:230,atk:48,range:155,speed:43},
{id:1,name:'이상해씨',type:'풀',color:'#77cba3',role:'밸런스',cost:100,cooldown:3,hp:340,atk:33,range:65,speed:34},
{id:4,name:'파이리',type:'불꽃',color:'#fb9879',role:'공격',cost:140,cooldown:4,hp:260,atk:58,range:95,speed:39},
{id:7,name:'꼬부기',type:'물',color:'#77c8ed',role:'방어',cost:180,cooldown:5,hp:650,atk:25,range:60,speed:26},
{id:133,name:'이브이',type:'노말',color:'#d9b28c',role:'스피드',cost:90,cooldown:2.5,hp:200,atk:30,range:55,speed:62},
{id:39,name:'푸린',type:'페어리',color:'#efa7ce',role:'방어',cost:210,cooldown:6,hp:800,atk:20,range:60,speed:23},
{id:52,name:'나옹',type:'노말',color:'#dbbd87',role:'스피드',cost:120,cooldown:3,hp:240,atk:35,range:55,speed:67},
{id:94,name:'팬텀',type:'고스트',color:'#ad94e8',role:'원거리',cost:300,cooldown:8,hp:350,atk:85,range:180,speed:34}];
export const byId=id=>roster.find(p=>p.id===id);
export function readDeck(){try{const a=JSON.parse(localStorage.getItem('frontline-deck'));if(Array.isArray(a)&&a.length===5&&new Set(a).size===5&&a.every(byId))return a}catch{}return [25,1,4,7,133]}
export async function loadPokemon(){let live=0;await Promise.all(roster.map(async p=>{let d;try{const r=await fetch(`https://pokeapi.co/api/v2/pokemon/${p.id}`,{signal:AbortSignal.timeout(3500)});if(!r.ok)throw Error();d=await r.json();live++}catch{d=await (await fetch(new URL(`../data/${p.id}.json`, import.meta.url))).json()}p.baseStats=d.stats;p.height=d.height;p.weight=d.weight}));return live===roster.length}
