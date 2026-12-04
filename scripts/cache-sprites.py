import urllib.request,concurrent.futures,pathlib,re
root=pathlib.Path(__file__).resolve().parents[1]
text=(root/'src/data.js').read_text()
ids=set()
for match in re.finditer(r'\[\d+,\[.*?\],\[([\d,]+)\]',text):ids.update(map(int,match[1].split(',')))
ids.update([20,18,28,12,76,95,55,26,68,94,59,65,149,150])
base='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'
def task(arg):
 i,animated=arg; ext='gif' if animated else 'png'; folder='animated' if animated else 'sprites';p=root/'assets'/folder/f'{i}.{ext}'
 if p.exists() and p.stat().st_size>100:return True
 url=base+(f'versions/generation-v/black-white/animated/{i}.gif' if animated else f'{i}.png')
 for attempt in range(3):
  try:
   data=urllib.request.urlopen(url,timeout=25).read()
   if not(data.startswith(b'GIF8') if animated else data.startswith(b'\x89PNG')):raise ValueError('Not image')
   p.write_bytes(data);return True
  except Exception as e:
   if attempt==2:return f'{i}.{ext}: {e}'
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
 results=list(pool.map(task,[(i,a) for i in sorted(ids) for a in (False,True)]))
print({'species':len(ids),'files':sum(x is True for x in results),'errors':[x for x in results if x is not True]})
