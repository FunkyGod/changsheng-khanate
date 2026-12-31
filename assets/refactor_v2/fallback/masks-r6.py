# Classify existing GLB vertices by read-only source provenance. No model exports.
from pathlib import Path
import sys,json
sys.dont_write_bytecode=True
out=Path(__file__).resolve().parent
sys.path.insert(0,str(out.parent/'studio'))
import fidelity as f
from mathutils import Vector as V
b=f.b; tags=[];data={}
def tag(coords,faces,h):
    stack=sys._getframe(1); lines=set();new=set();j=1;k=1
    while stack:
        path=stack.f_code.co_filename
        if path.endswith('build_chess.py'):
            lines.add(stack.f_lineno)
            if stack.f_code.co_name in ('horse','figure','sailboat'):
                j=stack.f_locals.get('j',1); k=stack.f_locals.get('k',1)
        if path.endswith('fidelity.py'):
            new.add(stack.f_lineno)
            if stack.f_code.co_name in ('mount','arms'):
                j=stack.f_locals.get('j',1); k=stack.f_locals.get('k',1)
        stack=stack.f_back
    key=''
    if new & {50} or lines & {126,127,128}:key='hoof'+str(k)+'/'+str(j)
    elif new & {145} or lines & {87}:key='string'
    elif new & {146,147} or lines & {88,89}:key='arrow'
    elif new & {136,138,140}:key='draw' if j>0 else 'bow'
    elif lines & {146,148}:key='foot'+str(j)
    elif lines & {202,206}:key='draw' if j>0 and card=='E-09' else 'sword' if j<0 else 'free'
    elif lines & {208,209,218,853,854,855,887}:key='sword'
    elif lines & {840,841,1157,914,1678,886,921,922,923}:key='shield'
    elif lines & {917,1687}:key='stakes'
    elif lines & {758}:key='oar'+str(j)
    elif lines & {774,775,776}:key='sail'
    elif lines & {694,695,1440,1441}:key='log'
    elif lines & {1439,1139}:key='rope'
    elif lines & {1016}:key='paper'
    elif lines & {718,1145}:key='seal'
    elif lines & {715,714,716}:key='panel'
    elif lines & {719,696}:key='flag'
    tags.extend([key]*len(coords));f.add_orig(coords,faces,h)
f.add_orig=f.add;b['add']=tag;f.add=tag
for card,a,l,path,_,cap,limits,_ in b['jobs']():
    if card not in ['E-09','E-11','E-12','E-15','E-16','E-21','E-22','E-26','B-06','B-07','F-14','F-17','T-04','E-25']:continue
    if card=='B-06' and not a.endswith('tran') or card.startswith('B') and l>1:continue
    tags.clear()
    b.update(key=card,asset=a,level=l,origin=V((0,0,0)),scale=1.,joint='Root',vertices=[],polygons=[],groups=[],dyes=[])
    if card in ['T-04','E-25']:
        f.arch=True;f.batu=False;f.mam=card=='E-25';f.lv=l
        f.coat,f.trim,f.shadow,f.main,f.dark=['A5432C']*5
        f.mount();f.clothes();f.face();f.arms();f.shot()
    else:
        b['building' if card[0]=='F' else 'troop']()
        if not b['vertices']:b['extended']()
        b['details']();b['polish']();b['refine'](cap)
    pts=b['vertices']
    if card=='F-17':
        for v in pts:v.x,v.y=-v.y,v.x
    assert len(pts)==len(tags)
    lo=V([min(p[i] for p in pts) for i in range(3)]);hi=V([max(p[i] for p in pts) for i in range(3)])
    c=(hi+lo)/2;c.z=lo.z;s=min(limits[i]/(hi[i]-lo[i]) for i in range(3))
    def pos(p):
        x,y,z=(V(p)-c)*s
        return [round(v,7) for v in [x,z,-y]]
    groups={}
    for p,t in zip(pts,tags):
        if t:groups.setdefault(t,[]).append(pos(p))
    print('MASK',a,l,list(groups))
    data[a+':'+str(l)]={'base':pos((0,0,0)),'unit':s,'groups':groups}
(out/'masks-r6.json').write_text(json.dumps(data,separators=(',',':')))
