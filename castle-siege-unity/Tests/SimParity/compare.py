import sys,re
a=open(sys.argv[1]).read().split('\n');b=open(sys.argv[2]).read().split('\n')
def parse(l): return dict(kv.split('=',1) for kv in l.split()[1:]) if '=' in l else {}
worst=0;first=None
for i,(x,y) in enumerate(zip(a,b)):
  if x.startswith('wx') or x.startswith('end'):
    if x!=y: print('DIFF',x,'|',y); first=first or i
    continue
  px,py=parse(x),parse(y)
  for k in px:
    if k=='th': vx=[float(v) for v in px[k].split('/')];vy=[float(v) for v in py[k].split('/')]
    else: vx=[float(px[k])];vy=[float(py.get(k,'nan'))]
    for u,v in zip(vx,vy):
      d=abs(u-v)/max(1,abs(u))
      if d>worst: worst=d
      if d>1e-6 and first is None: first=i; print('first diff line',i,k,u,v)
print('lines',len(a),len(b),'worst rel diff',worst, 'OK' if first is None and len(a)==len(b) else 'MISMATCH')
