import numpy as np, json, sys
from PIL import Image
from skimage.morphology import skeletonize
from scipy import ndimage as nd
a=np.array(Image.open('/home/claude/logo2/src.png').convert('RGBA')); ink=(a[...,3]>128)&(a[...,:3].sum(2)<384)
sk=skeletonize(ink)
# neighbours
ys,xs=np.where(sk); pts=set(zip(ys.tolist(),xs.tolist()))
def nb(p): 
    y,x=p; return [(y+dy,x+dx) for dy in(-1,0,1) for dx in(-1,0,1) if (dy or dx) and (y+dy,x+dx) in pts]
ends=[p for p in pts if len(nb(p))==1]
print('pix',len(pts),'ends',len(ends),ends,file=sys.stderr)
# longest path between endpoints via BFS from each end
from collections import deque
def bfs(s):
    d={s:None};q=deque([s]);last=s
    while q:
        u=q.popleft();last=u
        for v in nb(u):
            if v not in d:d[v]=u;q.append(v)
    return d,last
start=min(ends,key=lambda p:(p[1]>600, p[0]))  # the C tip (upper, left half)
start=[e for e in ends if e[1]<600][0] if any(e[1]<600 for e in ends) else ends[0]
d,last=bfs(start)
# farthest endpoint
far=max(ends,key=lambda e:0 if e not in d else sum(1 for _ in iter(int,1)) if False else 0) if False else None
def plen(e):
    n=0;u=e
    while u is not None:u=d[u];n+=1
    return n
far=max([e for e in ends if e in d],key=plen)
path=[];u=far
while u is not None:path.append(u);u=d[u]
path=path[::-1]; P=np.array([(x,y) for y,x in path],float)
# smooth + resample by arclength
k=9;ker=np.ones(k)/k
Ps=np.c_[np.convolve(np.pad(P[:,0],k//2,'edge'),ker,'valid'),np.convolve(np.pad(P[:,1],k//2,'edge'),ker,'valid')]
seg=np.r_[0,np.cumsum(np.hypot(*np.diff(Ps,axis=0).T))];N=170
t=np.linspace(0,seg[-1],N);R=np.c_[np.interp(t,seg,Ps[:,0]),np.interp(t,seg,Ps[:,1])]
dist=nd.distance_transform_edt(ink); wd=float(np.median([dist[int(y),int(x)] for x,y in P]))*2
x0,y0=R.min(0)-wd; R2=R-[x0,y0]; W,H=(R.max(0)-R.min(0))+2*wd
out={'w':round(float(W),1),'h':round(float(H),1),'sw':round(wd,1),'p':[[round(float(a),1),round(float(b),1)] for a,b in R2]}
json.dump(out,open('/home/claude/logo2/line.json','w'),separators=(',',':'))
print(out['w'],out['h'],out['sw'],len(out['p']),out['p'][0],out['p'][-1],file=sys.stderr)
# preview svg
d='M'+' L'.join(f'{a} {b}' for a,b in out['p'])
open('/home/claude/logo2/prev.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {out["w"]} {out["h"]}" width="600"><rect width="100%" height="100%" fill="#fff"/><path d="{d}" fill="none" stroke="#000" stroke-width="{out["sw"]}" stroke-linecap="round" stroke-linejoin="round"/></svg>')
