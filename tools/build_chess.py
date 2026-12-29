"""Generate the sculpted board set in Blender 4.2. Run with -- mvp, rest, or all."""
import bpy, sys, os, json, math, re, struct
from pathlib import Path
from math import pi, sin, cos
from mathutils import Vector as V
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/models'
PRE=ROOT/'assets/models_preview'
CACHE=ROOT/'assets/.model-staging'
for path in [OUT, PRE, CACHE]:
    path.mkdir(parents=True,exist_ok=True)
mode=sys.argv[-1]
if mode not in {'mvp','defense','units','rest','all','detail','rig','finish'}:
    raise SystemExit('Pass -- mvp, rest, or all after --python tools/build_chess.py')
cards={}
for line in (ROOT/'assets/concept_art/MANIFEST.md').read_text(encoding='utf8').splitlines():
    if re.match(r'^\| [A-Z]-\d+',line):
        _,key,aid,title,mvp,_,_,_,palette,_=map(str.strip,line.split('|'))
        cards[key]=(aid.strip(chr(96)),title,mvp=='是',re.findall('#([A-F0-9]{6})',palette))
assert len(cards)==76
ink,iron,wood,oak,brass,gold,ivory,red,green,teal,blue,silver,orange,purple,mint,skin,ice,snow,scarlet='2B2118 33302E 7E5A3C B77A40 D4A13B F2C14E E4D2AD C43E2B 2D8A6E 1F7A8C 30527A 8A99A8 E85D2A 9B72CF 6EE7B7 D99862 A9D2E2 EFE6D5 8C2D2D'.split()
Z=V((0,0,1))
Y=V((0,1,0))
X=V((1,0,0))
def color(h):
    return tuple((int(h[i:i+2],16)/255+.055)**2.4/1.055**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3294.6 for i in (0,2,4))
def add(coords,faces,h):
    start=len(vertices)
    vertices.extend([origin+scale*V(v) for v in coords])
    for i,face in enumerate(faces):
        polygons.append(tuple(start+index for index in face))
        dyes.append(h if isinstance(h,str) else h[i%len(h)])
    groups.extend([joint]*len(coords))
def rings(loops,h,caps='bt'):
    n=len(loops[0])
    faces=[]
    for i in range(len(loops)-1):
        for j in range(n):
            a=i*n+j;b=i*n+(j+1)%n
            faces.append((a,b,b+n,a+n))
    if 'b' in caps:faces.append(tuple(reversed(range(n))))
    if 't' in caps:faces.append(tuple(range((len(loops)-1)*n,len(loops)*n)))
    add(sum(loops,[]),faces,h)
def lat(p,profile,h,n=8,ratio=1,angle=0,caps='bt'):
    rings([[(p[0]+r*cos(angle+2*pi*j/n),p[1]+r*ratio*sin(angle+2*pi*j/n),p[2]+z) for j in range(n)] for z,r in profile],h,caps)
def cyl(p,r,z,h,n=8,top=None,caps='bt'):
    lat(p,[(0,r),(z,top or r)],h,n,caps=caps)
def ball(p,r,h,n=6):
    a,b,c=r
    lat(p,[(-c,.37*a),(-c*.18,a),(c*.58,a*.83),(c,a*.35)],h,n,b/a)
def beam(p,q,r,h,n=4,end=None):
    u,v=V(p),V(q)
    d=(v-u).normalized()
    right=d.cross(Y if abs(d.y)<.96 else X).normalized()
    up=d.cross(right)
    rings([[point+rad*(cos((2*j+1)*pi/n)*right+sin((2*j+1)*pi/n)*up) for j in range(n)] for point,rad in [(u,r),(v,end or r)]],h)
def box(p,size,h):
    x,y,z=p;a,b,c=[v*.5 for v in size]
    rings([[(x-a,y-b,t),(x+a,y-b,t),(x+a,y+b,t),(x-a,y+b,t)] for t in (z-c,z+c)],h)
def plate(coords,h):
    add(coords,[tuple(range(len(coords)))],h)
def chain(points,r,h,n=4):
    for a,b in zip(points,points[1:]):beam(a,b,r,h,n)
def jewel(x,y,z,r,h):
    plate([(x-r,y,z),(x,y,z-r),(x+r,y,z),(x,y,z+r)],h)
def coin(x,y,z,r,h=gold):
    beam((x,y+.025,z),(x,y-.025,z),r,h,8)
    jewel(x,y-.027,z,r*.56,oak)
def flag(x,y,z,height,h=red,s=1):
    beam((x,y,z),(x,y,z+height),.026*s,wood)
    z+=height
    cyl((x,y,z),.07*s,.14*s,gold,5,.008*s)
    for i,(a,b) in enumerate([(0,.26),(.26,.52),(.52,.8)]):
        fn=lambda t,d:(x-t*s,y+sin(t*8)*.08*s,z+(sin(9*t)*.06-.03-d)*s)
        plate([fn(a,0),fn(b,0),fn(b,.38 if i<2 else .28),fn(a,.38)],h)
        plate([fn(a,.38),fn(b,.38 if i<2 else .28),fn(b,.415 if i<2 else .315),fn(a,.415)],gold)
    jewel(x-.34*s,y-.065*s,z-.21*s,.115*s,gold)
def fire(x,y,z,s):
    cyl((x,y,z),.19*s,.13*s,iron,8,.28*s)
    cyl((x,y,z+.11*s),.29*s,.05*s,brass)
    for j in [-1,1,0]:
        flame='D94E2A' if key=='S-01' else orange
        beam((x+j*.12*s,y,z+.15*s),(x+(j*.2+.09)*s,y,z+(.74-abs(j)*.2)*s),.14*s,flame if j else 'FFD166',5,.008*s)
def bow(x,y,z,s,d=1,h=gold):
    pts=[(x+s*d*a,y,z+s*b) for a,b in [(.05,-.57),(-.03,-.5),(.12,-.28),(.16,0),(.12,.28),(-.03,.5),(.05,.57)]]
    chain(pts,.036*s,h,3)
    chain([pts[0],(x-.34*s*d,y,z),pts[-1]],.009*s,ivory,3)
    beam((x-.43*s*d,y,z),(x+.4*s*d,y,z),.021*s,wood,3)
    beam((x+.36*s*d,y,z),(x+.57*s*d,y,z),.065*s,gold,4,.005*s)
def spear(p,q,h=silver):
    d=(V(q)-V(p)).normalized()
    beam(p,q,.029,oak)
    beam(q,V(q)+d*.26,.087,h,4,.005)
    beam(q,V(q)-d*.12,.047,red,4)
def sword(p,d=1,h=silver,size=1):
    v=V(p)
    at=lambda x,z:v+V((d*x*size,0,z*size))
    beam(at(0,-.1),at(.12,.12),.034,wood)
    beam(at(-.06,.17),at(.21,.015),.035,gold)
    beam(at(.08,.1),at(.38,.5),.071,h,4,.087)
    beam(at(.38,.5),at(.46,.79),.09,h,4,.004)
def shield(x,y,z,h,large=False):
    if large:
        box((x,y,z),(.62,.12,.85),brass)
        box((x,y-.07,z),(.53,.05,.76),h)
    else:
        beam((x,y+.055,z),(x,y-.035,z),.32,brass,10)
        beam((x,y-.03,z),(x,y-.09,z),.278,h,10,.254)
    jewel(x,y-.1,z,.19,gold)
    jewel(x,y-.11,z,.105,scarlet)
def horse(coat,trim,armor=False,wolf=False):
    ball((0,0,.73),(.65,.25,.275),coat,6 if key=='H-02' else 7)
    beam((.35,0,.78),(.61,0,1.19),.275,coat,6,.165)
    beam((.28,0,.95),(.53,0,1.28),.145,ink,4,.09)
    beam((.56,0,1.21),(.91,0,1.02),.207,coat,6,.115)
    beam((.79,0,1.09),(.835,0,1.06),.16,brass if armor else trim,5)
    for j in [-1,1]:
        beam((.57,j*.09,1.27),(.52,j*.135,1.47 if wolf else 1.4),.065,coat,4,.006)
        jewel(.69,j*.186,1.182,.047,ice if wolf else ink)
        jewel(.875,j*.113,1.049,.027,ink)
        plate([(.58,.184*j,1.32),(.545,.186*j,1.289),(.805,.135*j,1.039),(.831,.135*j,1.064)],trim)
        plate([(.57,.073*j,1.32),(.478,.074*j,1.387),(.277,.159*j,1.024),(.423,.15*j,1.176)],ink)
        for k in [-1,1]:
            a=(.38*k,.15*j,.71);b=(k*.41+j*.16,j*.19,.37+.09*j*k)
            c=(k*.52+j*.21,.18*j,.078+.16*(j*k>0))
            beam(a,b,.125,coat,4,.085)
            beam(b,c,.076,coat,4,.058)
            beam(c,(c[0]+.065,c[1],c[2]-.077),.088,ink)
        plate([(-.4,j*.21,.92),(.23,j*.21,.92),(.24,j*.27,.61),(-.21,j*.28,.49),(-.46,j*.26,.62)],trim)
        jewel(-.14,j*.284,.7,.14,gold)
        if armor:
            for l in range(3):
                box((.26+l*.09,j*.205,.81+l*.095),(.18,.081,.15),silver if l!=1 else trim)
    beam((-.49,0,.8),(-.85,.015,.58),.14,ink,5,.105)
    beam((-.81,0,.6),(-1.09,0,.69),.115,ink,4,.017)
def figure(h,t,gear,ride=False,helmet='cap',cloak=True,back=False):
    global joint
    old=joint
    def bind(n):
        global joint
        if key[0]=='H':joint=n
    bind('Body')
    if not ride:
        for j in [-1,1]:
            bind('Leg'+str(j))
            beam((0,.13*j,.51),(-.08*j,.18*j,.09),.14,iron)
            bind('Boot'+str(j))
            box((.02-.08*j,.18*j,.079),(.29,.19,.158),wood)
    bind('Body')
    lat((0,0,0),[(.32,.32),(.69,.235),(.95,.343),(1.03,.19)],h,7,.92)
    cyl((0,0,.598),.283,.082,brass,7,.267,'')
    jewel(0,-.287,.625,.085,gold)
    if cloak:
        bind('Cloak')
        rear=(-1.29 if key in ('F-02','H-02') else -1.08) if ride else -.57
        zz=.8 if ride else .22
        for j in [-1,1]:
            hem=snow if key=='H-01' else t
            ridge=(-.415 if ride else -.314,.235*j,1.099 if ride else .689)
            p=[(-.15,0,1),(-.13,.26*j,.98),(rear,.43*j,zz-.09),(rear-.17,.19*j,zz+.04),(rear+.06,0,zz)]
            add(p+[ridge],[(k,(k+1)%5,5) for k in range(5)],[hem,hem,hem,gold if key=='H-11' else hem,hem])
            plate([p[2],p[3],(rear-.12,.318*j,zz-.159 if ride else zz-.187)],hem)
            plate([(-.14,.248*j,.985),(-.12,.274*j,.972),(rear,.447*j,zz-.10),(rear,.41*j,zz-.072)],gold)
    bind('Head')
    first=len(vertices)
    face=iron if helmet in ['mask','hood'] else skin
    beard=iron if key in ('H-01','H-05','H-11','B-03') else wood if key in ('E-02','E-15','E-04') else ink
    sides=7
    head_colors=[face,face,beard,beard,beard,face,face,face]
    lat((0,0,1.025),[(0,.18),(.404,.265)],head_colors,sides,caps='b')
    cyl((0,0,1.38),.306,.095,t,8,.283,'b')
    cyl((0,0,1.475),.285,.206,h,8,.061,'t')
    if helmet=='straw':cyl((0,0,1.39),.48,.22,oak,9,.085)
    if helmet=='fur':cyl((0,0,1.34),.309,.105,ivory,8)
    if helmet=='hood':cyl((-.055,0,1.05),.255,.35,wood,7,.29)
    for j in (-1,1):
        if helmet=='mask':
            plate([(.285,0,1.217),(.172,j*.19,1.231),(.15,j*.144,1.052),(.258,0,1.007)],h)
        eye=('FF5029' if key=='B-01' and level==2 else gold) if helmet in ('mask','hood') else ink
        plate([(.252,.029*j,1.237),(.191,.152*j,1.252),(.191,.156*j,1.287),(.256,.027*j,1.268)],eye)
        plate([(.257,0,1.277),(.182,.17*j,1.318),(.192,.128*j,1.354),(.257,0,1.309)],brass if helmet=='mask' else ink)
        if helmet not in ('mask','hood'):
            length=.856 if key in ('H-01','H-04','H-06','B-03') else 1.02 if key in ('H-07','H-09','H-10','E-01') else .944
            plate([(.208,.004*j,1.142),(.172,.138*j,1.181),(.166,.135*j,1.074),(.231,0,length)],beard)
            plate([(.236,0,1.171),(.226,0,1.119),(.183,.151*j,1.105)],beard)
    add([(.238,0,1.318),(.214,-.054,1.177),(.214,.054,1.177),(.297,0,1.17)],[(0,1,3),(0,3,2),(1,2,3)],gold if helmet=='mask' else face)
    if helmet not in ('hood','mask','straw'):
        beam((0,0,1.665),(-.23,0,1.78),.075,t,5,.044)
    if key[0] in 'HB':
        cyl((0,0,1.442),.301,.042,gold,8,caps='')
        beam((0,0,1.62),(-.13,0,1.905),.087,t,4,.01)
    for j in [-1,1]:
        d=-1 if back else 1
        if back and j==-1:
            for v in vertices[first:]:
                v.x=2*origin.x-v.x
                v.y=2*origin.y-v.y
        bind('Arm'+str(j))
        end=(.39*d,j*.318,.91 if j==-1 else .7)
        if gear=='javelin' and j==-1:end=(.11,-.34,1.39)
        if gear=='bow' and j==1:end=(.07*d,.05,1.09)
        beam((0,j*.21,.924),end,.125,h,5,.09)
        if not ride or key[0] in 'FBH':
            cyl((0,j*.272,.875),.19,.146,t,5,.117,'t')
        bind('Hand'+str(j))
        beam(end,(end[0]+.092*d,end[1],end[2]),.089,skin,4)
    bind('Weapon')
    if gear=='bow':bow(.47*d,-.319,.93,.87,d,mint if key=='F-07' else gold)
    if gear=='spear':spear((-.39,-.325,.51),(1.01,-.325,1.22))
    if gear=='crossbow':
        beam((-.01,-.3,.89),(1.02,-.3,1.05),.065,wood)
        chain([(.57,-.78,.98),(.81,-.3,1),(.57,.18,.98)],.046,brass)
        chain([(.57,-.78,.98),(.08,-.3,.9),(.57,.18,.98)],.011,ivory,3)
        box((-.17,-.29,.56),(.18,.132,.36),oak)
    if gear=='javelin':
        spear((-.79,-.34,1.57),(.87,-.34,1.25),'C9182B')
        for t0 in range(3):beam((-.26,-.32,.4),(-.62+t0*.13,-.32,1.3),.03,brass,3)
    if gear in ['sword','dual','knife']:sword((.41,-.32,.93),1,silver,.51 if gear=='knife' else 1)
    if gear in ['dual','knife']:sword((.42,.315,.7),1,ice,.58 if gear=='knife' else 1.16)
    joint=old
def mounted(coat,h,t,weapon,helm='cap',armored=False,back=False):
    global scale,origin
    horse(coat,t,armored,key=='E-19')
    old=origin,scale
    origin=origin+V((-.05,0,.56))*scale
    scale*=.79
    figure(h,t,weapon,True,helm,True,back)
    origin,scale=old


def sub(p,s,fn,*args):
    global scale,origin
    old=origin,scale
    origin=origin+V(p)*scale
    scale*=s
    fn(*args)
    origin,scale=old
def tent(h,t,n=1,spire=False):
    lat((0,0,0),[(0,.76),(.63,.72),(.77,.67),(1.03 if not spire else 1.54,.125)],h,10)
    for z,r in [(.03,.77),(.535,.745),(.66,.732)]:
        cyl((0,0,z),r,.056,t,10)
    for j in [-1,1]:
        plate([(0,-.766,.68),(j*.253,-.768,.68),(j*.37,-.788,0),(j*.184,-.789,0)],red if h==ivory else t)
        beam((j*.28,-.744,0),(j*.24,-.719,.69),.034,brass)
    box((0,-.752,.3),(.34,.039,.6),ink)
    box((0,-.77,.665),(.62,.06,.085),gold)
    for i in range(n):cyl((0,0,1.026-.068*i),.19+.11*i,.054,brass if i%2 else gold,10,.125+.11*i)
    cyl((0,0,1 if not spire else 1.5),.13,.32,gold,6,.014)
    for j in range(8):
        a=j*pi/4
        beam((.683*cos(a),.683*sin(a),.722),(.104*cos(a),.104*sin(a),1.03 if not spire else 1.55),.021,oak,3)
def wheels():
    for x in [-.49,.49]:
        for y in [-1,1]:
            beam((x,y*.37,.215),(x,y*.51,.215),.206,wood,7)
            beam((x,y*.51,.215),(x,y*.535,.215),.14,oak,6)
            beam((x,y*.53,.215),(x,y*.584,.215),.063,gold,5)
    box((0,0,.304),(1.63,.87,.157),wood)
def building():
    n=(level-1)%3+1
    if key in ('T-01','F-01'):
        tall=key=='F-01'
        z=.57+n*.26+(.45 if tall else 0)
        lat((0,0,0),[(0,.776),(z,.515)],iron,4,1,pi/4)
        for i in range(n):
            lat((0,0,z*i/n),[(0,.832-.237*i/n),(.082,.832-.237*i/n)],wood if i%2 else oak,4,1,pi/4)
            box((0,-.58+.182*i/n,z*i/n+.047),(1.16-.3*i/n,.085,.093),brass)
        for x in [-1,1]:
            for y in [-1,1]:
                beam((x*.555,y*.555,0),(x*.35,y*.35,z),.081,wood)
                box((x*.38,y*.38,z+.12),(.19,.19,.29),iron)
        box((0,0,z),(.995,.995,.11),wood)
        for i in range(n):coin((i-(n-1)/2)*.21,-.504,z-.059,.088)
        jewel(0,-.528,z*.41,.166,gold)
        flag(-.39,.23,z,1.14,red,.74)
        if tall:bow(.25,-.11,z+.83,1.38+n*.128)
        else:
            beam((-.391,.23,z+1),(.45,.23,z+1),.044,wood)
            sub((0,-.09,z),.5,figure,iron,red,'bow',False,'cap',False)
    if key in ('T-02','F-03'):
        wheels()
        big=key=='F-03'
        for j in [-1,1]:
            for i in [-1,1]:
                beam((.65*i,j*.31,.348),(0,j*.31,1.17),.099,oak)
            beam((-.77,.36*j,.43),(.77,.36*j,.43),.063,brass)
        beam((0,-.47,1.112),(0,.47,1.112),.089,brass,6)
        end=.68+n*.091+big*.2
        beam((-.53,0,.81),(end,0,1.11+.61*end),.103,wood)
        for j in ([-.22,.22] if big else [0]):
            box((-.524,j,.636),(.301,.34,.23),oak)
            ball((-.54,j,.805),(.172+n*.022,.18,.186),silver,5)
        p=(end,0,1.11+.61*end)
        beam(p,(end,0,p[2]-.33),.021,ivory,3)
        ball((end,0,p[2]-.39),(.119,.12,.14),ink,5)
        flag(-.67,.308,.4,.73+n*.122,red,.74)
    if key=='F-04':
        wheels()
        beam((-.43,0,.554),(.58,0,1.537),.39,brass,10,.28)
        for x in [-.29,.04,.48]:
            beam((x,0,.98+x),(x+.08,0,1.06+x),.39 if x<.4 else .332,orange,10)
        beam((.582,0,1.544),(.63,0,1.592),.24,ink,10)
        for i in range(n):ball((-.57+.239*i,-.36,.493),(.117,.117,.117),iron,5)
        fire(-.52,0,.79,.42)
    if key=='T-03':
        tent(ivory,red,n);fire(.29,-.944,0,.65)
    if key in ('F-05','F-06'):
        for j in [-1,1]:
            for z in (.165,.367):
                beam((-.89,.6*j,z),(.89,.6*j,z),.036,oak)
                beam((.89*j,-.6,z),(.89*j,.6,z),.036,oak)
            for i in range(6):cyl((-.89+.353*i,j*.6,0),.049,.485,wood,4,.025)
        if key=='F-05':
            sub((.14,-.03,0),.624,horse,wood,red)
            for j in [-1,1]:box((j*.48,.39,.69),(.12,.14,1.38),wood)
            box((0,.39,1.32),(1.33,.34,.153),oak)
            box((0,.31,1.084),(.71,.16,.353),gold)
            jewel(0,.22,1.08,.139,wood)
            flag(-.61,.28,.39,1.107,red,.64)
            for i in range(n):cyl((.66-i*.189,.25,1.026),.079,.146,brass,6,.025)
        else:
            sub((-.29,.32,0),.646,tent,ivory,red,n)
            for x in [-.58,-.11,.36]:
                ball((x,-.289,.346),(.223,.18,.195),'E0E5EB')
                ball((x+.136,-.421,.29),(.124,.1,.132),ink,4)
                for j in [-1,1]:beam((x+.111*j,-.275,.23),(x+.111*j,-.28,0),.053,wood)
            for i in range(n):ball((.402+i*.134,.265,.186),(.17,.17,.223),brass,5)
            coin(.597,.214,.752,.145,silver)
    if key=='S-01':
        for i in range(4):box((0,0,.082+i*.156),(1.06-.062*i,1.06-.062*i,.145),wood if i%2 else oak)
        z=.632
        if n==2:
            for j in [-1,1]:
                for k in [-1,1]:box((j*.345,k*.345,.962),(.129,.129,.692),red)
            box((0,0,1.306),(.962,.962,.142),oak)
            cyl((0,-.345,.845),.189,.319,brass,8,.063)
            z=1.389
        for i in range(4):
            for j in [-1,1]:box((j*.416,-.403+.266*i,z),(.142,.18,.211),wood)
        fire(0,0,z,1.32)
        flag(-.41,.334,z,.87,red,.75)
        if n==2:
            for i in range(3):ball((.1*sin(i*3),.05,2.426+i*.29),(.19+i*.046,.17+i*.047,.198+i*.04),['B79B6E','C8AE82',ivory][i],5)
    if key in ['T-04','F-02','F-07','F-08']:
        mounted(wood if key!='F-02' else iron,iron if key=='F-02' else brass,green,'javelin' if key=='F-08' else 'bow','cap',n==3 and key!='T-04',key=='T-04')
        for i in range(n):
            if key=='T-04':beam((-.303+i*.14,-.3,.687),(-.303+i*.14,-.34,.687),.058,gold,5)
            else:coin(-.303+i*.14,-.3,.687,.062)
        if key=='F-07':
            for i in range(3):beam((-.351,-.173,.829),(-.801,-.189,1.08+i*.156),.119,ivory,4,.005)
        if key.startswith('F'):flag(-.449,.104,.804,.546+n*.101,green,.47)
def troop():
    if key=='E-01':figure(wood,ivory,'bow',False,'fur',False)
    if key=='E-02':figure(wood,brass,'spear',False,'cap',False)
    if key=='E-03':figure(wood,blue,'crossbow',False,'cap',False)
    if key=='E-04':mounted(wood,'B79B6E',blue,'sword','fur')
    if key=='E-05':mounted(iron,'3A3D42',silver,'spear','mask',True);shield(.007,-.415,1.089,iron)
    if key=='E-06':figure(ink,wood,'knife',False,'hood')
    if key=='H-01':
        figure(iron,snow,'bow',False,'fur')
        flag(-.314,.283,.36,1.751,snow,.79)
        beam((-.314,.279,1.812),(-1.14,.279,1.812),.036,gold)
        for i in range(9):
            x=-.391-i*.088
            plate([(x,.279,1.811),(x-.076,.279,1.811),(x-.228,.235,1.294+.048*(i%3)),(x-.128,.228,1.396)],snow)
    if key=='H-02':mounted(iron,'2C3E50',mint,'dual')
    if key=='H-08':
        figure('4A4E54',orange,'none')
        ball((.502,-.301,.771),(.205,.202,.227),wood)
        beam((-.32,.09,.414),(-.53,.14,1.812),.078,brass)
        fire(.553,-.302,.979,.31)
    if key=='B-01':
        mounted(snow,'C0C5CE',green,'sword','mask',True)
        if level==2:
            for i in range(3):
                plate([(-.18,.11,1.306),(-1.27,.32,1.37+i*.19),(-1.01,.39,1.131+i*.19),(-.21,.212,1.18)],green)
                ball((-.65+i*.39,.23,.118),(.341,.21,.144),ivory,5)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def export(path,cap,limits):
    mesh=bpy.data.meshes.new(path.stem)
    mesh.from_pydata(vertices,[],polygons)
    mesh.update()
    ob=bpy.data.objects.new(path.stem,mesh)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    channel=mesh.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='CORNER')
    # Keep ordinary troops at one draw. A second finish distinguishes metal on showcase pieces.
    metal={brass,gold,silver,'E2B447','E8B931','D4AF37','C0C5CE','D8DEE9'}
    glow={'T-07':mint,'F-13':mint,'F-12':'7BC950','T-09':purple,'F-18':purple,
          'T-06':'FF9F1C','F-11':orange,'B-01':'FF5029','S-01':'FFD166'}.get(key)
    surfaces={}
    for face,h in zip(mesh.polygons,dyes):
        finish='Ember' if h==glow else 'Gilt' if h in metal and key[0] in 'HBCF' else 'Dye'
        if finish not in surfaces:
            mat=bpy.data.materials.new(finish)
            mat.use_nodes=True
            mat.use_backface_culling=False
            bs=mat.node_tree.nodes.get('Principled BSDF')
            bs.inputs['Roughness'].default_value=.38 if finish=='Gilt' else .74
            bs.inputs['Metallic'].default_value=.34 if finish=='Gilt' else .02
            if finish=='Ember':
                bs.inputs['Emission Color'].default_value=(*color(glow),1)
                bs.inputs['Emission Strength'].default_value=.46
            surfaces[finish]=len(mesh.materials)
            mesh.materials.append(mat)
        face.material_index=surfaces[finish]
        rgb=color(h)
        loops=face.loop_indices
        heights=[vertices[mesh.loops[i].vertex_index].z for i in loops]
        span=max(heights)-min(heights)
        for i,z in zip(loops,heights):
            k=(z-min(heights))/span if span>.025 else .58
            shade=.86+.14*k if finish!='Gilt' else .8+.20*k
            if span<=.025:shade=1.08 if face.normal.z>.75 else 1.
            channel.data[i].color=(*(min(1,c*shade) for c in rgb),1)
    lo=V([min(v[i] for v in vertices) for i in range(3)])
    hi=V([max(v[i] for v in vertices) for i in range(3)])
    center=(lo+hi)*.5
    center.z=lo.z
    factor=min(limits[i]/(hi[i]-lo[i]) for i in range(3))
    for v in mesh.vertices:v.co=(v.co-center)*factor
    if key.startswith('H'):
        attach_rig(ob,center,factor)
    assert sum(len(f)-2 for f in polygons)<=cap
    result=bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_texcoords=False,export_normals=True,export_attributes=False,export_animations=False)
    assert 'FINISHED' in result
    if key.startswith('H'):
        data=path.read_bytes()
        end=20+int.from_bytes(data[12:16],'little')
        tree=json.loads(data[20:end])
        nodes=tree['nodes']
        for idx,node in enumerate(nodes):
            if 'skin' not in node:continue
            for parent in nodes:
                if idx in parent.get('children',[]):
                    assert not any(k in parent for k in ('matrix','translation','rotation','scale'))
                    parent['children'].remove(idx)
                    tree['scenes'][0]['nodes'].append(idx)
        raw=json.dumps(tree,separators=(',',':')).encode()
        raw+=b' '*(-len(raw)%4)
        full=struct.pack('<4sIII4s',b'glTF',2,20+len(raw)+len(data)-end,len(raw),b'JSON')+raw+data[end:]
        path.write_bytes(full)
def inspect(path,cap):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    result=bpy.ops.import_scene.gltf(filepath=str(path),disable_bone_shape=True)
    assert 'FINISHED' in result
    points=[];tris=0
    for ob in bpy.context.scene.objects:
        if ob.type!='MESH':continue
        me=ob.data
        assert not me.validate(),path
        assert len(me.color_attributes),path
        me.calc_loop_triangles()
        assert all(t.area>1.e-12 for t in me.loop_triangles),path
        tris+=len(me.loop_triangles)
        points.extend(ob.matrix_world@v.co for v in me.vertices)
    assert all(math.isfinite(x) for p in points for x in p)
    assert 0<tris<=cap,(path,tris)
    lo=[min(p[i] for p in points) for i in range(3)]
    hi=[max(p[i] for p in points) for i in range(3)]
    assert abs(lo[2])<.0001 and max(abs(hi[i]+lo[i]) for i in (0,1))<.001
    data=path.read_bytes()
    assert data[:4]==b'glTF'
    tree=json.loads(data[20:20+int.from_bytes(data[12:16],'little')])
    assert not tree.get('images') and all('uri' not in b for b in tree['buffers'])
    return tris,[round(hi[i]-lo[i],5) for i in (0,2,1)]
def jobs():
    for card,(aid,name,mvp,palette) in cards.items():
        if mode=='mvp' and not mvp or mode in ('rest','defense','units') and mvp:continue
        if mode=='rig' and card[0]!='H':continue
        if mode=='finish' and card not in finish_cards:continue
        if mode=='defense' and card[0] not in 'TFS':continue
        if mode=='units' and card[0] in 'TFS':continue
        if mode=='detail' and card[0]!='H' and card not in fine_cards:continue
        code=card[0]
        kind={'T':'tower','F':'tower','S':'tower','H':'hero','E':'enemy','B':'boss','C':'scene'}[code]
        count=3 if code in 'TF' or card in ['S-02','B-07'] else 2 if code=='B' or card=='S-01' else 1
        for asset in ([aid+'_tran',aid+'_raden'] if card=='B-06' else [aid]):
            for num in range(1,count+1):
                lv=num+3 if code=='F' else num
                suffix={'tower':f'_lv{lv}','hero':'_piece','enemy':'','boss':f'_p{lv}','scene':''}[kind]
                folder={'tower':'towers','hero':'heroes','enemy':'enemies','boss':'bosses','scene':'scene'}[kind]
                file=f'{folder}/{asset}{suffix}.glb'
                elite=card in ['E-08','E-20','E-24','E-26']
                cap=6000 if code=='C' else 1500 if code in 'FB' or elite else 800
                w,h={'T':(.78,.95),'F':(.9,1.18),'S':(.78,.95),'H':(.4,.56),'E':(.68,.78) if elite else (.42,.50),'B':(.96,1.12),'C':(10,3.6)}[code]
                yield card,asset,lv,file,kind,cap,(w,w,h),palette
def build():
    global key,asset,level,origin,scale,vertices,polygons,dyes,joint,groups
    reset()
    batch=[]
    for key,asset,level,file,kind,cap,limits,palette in jobs():
        origin=V((0,0,0));scale=1.;joint='Root'
        vertices=[];polygons=[];dyes=[];groups=[]
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.object.delete(use_global=False)
        if kind=='tower':building()
        else:troop()
        if not vertices:extended()
        details()
        polish()
        refine(cap)
        assert set(palette)<=set(dyes),(key,set(palette)-set(dyes))
        if key=='H-03':
            for p,bone in zip(vertices,groups):
                if bone in ('Root','Weapon') and p.x>.14 and p.y<-.062 and p.z>1.015:
                    p.x+=(p.z-1.015)*.437
        if key=='E-18':
            for p in vertices:
                p.z-=.227*min(1,max(0,(p.z+.018)/.42))
                if p.z>.621:p.x+=.124*(p.z-.621)
        if key=='B-07' and level==3:
            for p in vertices:
                if p.z>1.247:
                    p.x+=.32*(p.z-1.247)
                    p.z=1.247+.688*(p.z-1.247)
        # Gates, stairs and the camp approach were drawn on -Y in the construction plane.
        if key in ('T-03','T-08','T-09','F-05','F-06','F-17','F-18','S-01','S-02','B-03','C-01'):
            for v in vertices:v.x,v.y=-v.y,v.x
        path=CACHE/Path(file).name
        print('BUILD',key,path.name,sum(len(f)-2 for f in polygons),flush=True)
        export(path,cap,limits)
        tris,bbox=inspect(path,cap)
        dst=OUT/file
        dst.parent.mkdir(exist_ok=True)
        os.replace(path,dst)
        batch.append(dict(kind=kind,id=file,assetId=asset,level=level,cardId=key,file=file,tris=tris,bbox=bbox,palette=['#'+c for c in palette],**({'phase':level} if kind=='boss' else {})))
    if mode!='all' and (OUT/'manifest.json').is_file():
        current={m['id'] for m in batch}
        batch+=[m for m in json.loads((OUT/'manifest.json').read_text())['models'] if m['id'] not in current]
    models=sorted(batch,key=lambda m:(m['cardId'],m['file']))
    matchers={folder:sorted({m['assetId'] for m in models if m['file'].startswith(folder+'/')}) for folder in ['towers','enemies','heroes','bosses']}
    if 'boss_viet_java_tran' in matchers['bosses']:matchers['bosses'].append('boss_viet_java')
    result={'version':1,'matchers':matchers,'models':models,'aliases':{'boss_viet_java':['boss_viet_java_tran','boss_viet_java_raden']}}
    (CACHE/'manifest.json').write_text(json.dumps(result,indent=2))
    os.replace(CACHE/'manifest.json',OUT/'manifest.json')
    print('COMPLETE',len(models),sum((OUT/m['file']).stat().st_size for m in models))


def orbiter(x,y,z,r,tilt,h,n=14):
    line=[(x+r*cos(a),y+r*sin(a)*cos(tilt),z+r*sin(a)*sin(tilt)) for a in (2*pi*i/n for i in range(n+1))]
    chain(line,.034,h,3)
def tusker(h,t):
    boss=key in ('B-02','B-06')
    coat='686871' if key!='E-24' else '53654B'
    ball((-.104,0,.868),(.808,.458,.49),coat,8)
    for j in (-1,1):
        for i in (-1,1):
            cyl((i*.467,j*.257,.041),.136,.745,coat,6,.19)
            cyl((i*.467,j*.257,0),.159,.115,gold if boss else wood,6)
        ball((.53,j*.322,1.103),(.215,.161,.341),coat,5)
        beam((.672,j*.198,.946),(1.155,j*.293,.79),.069,snow,5,.031)
        beam((1.155,j*.293,.79),(1.342,j*.308,.937),.042,gold if boss else snow,4,.004)
        box((.817,j*.248,1.19),(.059,.055,.063),red if boss and level>1 else ink)
        plate([(-.751,.375*j,1.107),(.31,.367*j,1.211),(.31,.465*j,.654),(-.191,.49*j,.517),(-.735,.41*j,.693)],t)
        jewel(-.191,.493*j,.858,.269,brass)
        jewel(-.191,.495*j,.858,.186,h)
        jewel(-.191,.497*j,.858,.071,gold)
    ball((.641,0,1.128),(.333,.356,.354),coat)
    lat((.651,0,1.284),[(0,.363),(.14,.291),(.23,.114)],h,7)
    cyl((.652,0,1.29),.371,.051,gold,7)
    chain([(.856,0,1.099),(1.033,0,.878),(1.14,0,.56),(1.32,0,.56),(1.39,0,.774)],.112,coat,6)
    box((-.155,0,1.34),(1.019,.84,.157),h)
    box((-.155,0,1.417),(1.049,.874,.049),gold)
    for i in [-1,1]:
        for j in [-1,1]:
            beam((-.154+.364*i,j*.315,1.418),(-.154+.364*i,j*.315,2.11),.045,brass)
    if key=='E-24' or key=='B-06':
        cyl((-.166,0,1.424),.28,.366,wood)
        cyl((-.166,0,1.79),.294,.061,ivory)
        for j in [-1,1]:spear((-.346,j*.318,1.42),(-.54,j*.411,2.31),green)
    else:sub((-.13,0,1.466),.326,figure,h,t,'none',False,'cap',False)
    n=level-3 if key=='F-10' else level if boss else 1
    r=.613+.052*n
    cyl((-.16,0,2.094),r,.278,t,8,.127)
    cyl((-.16,0,2.085),r+.012,.061,gold,8,r-.04)
    for i in range(n):cyl((-.16,0,2.356+i*.077),.11-i*.017,.099,gold,6,.064)
    if boss and level>1:
        for i in range(5):beam((-.192,0,2.25),(-.68+i*.24,.05,2.62+.146*(2-abs(i-2))),.097,t,4,.01)
def rockets(x,y,z,n):
    for j in range(n):
        a=(j-(n-1)/2)*.26
        p=V((x+.091*(j-(n-1)/2),y,z))
        u=V((sin(a),0,cos(a)))
        q=p+.626*u
        beam(p,q,.086,brass,5)
        beam(q-.19*u,q,.094,red,5)
        beam(q,q+.185*u,.106,'F77F00',5,.007)
def advanced():
    n=(level-1)%3+1
    if key in ('T-05','F-09'):
        wheels()
        sub((-.244,0,.494),.97,rockets,0,0,0,2+n)
        if key=='F-09':sub((-.42,.252,.694),.877,rockets,0,0,0,3)
        ball((.832,0,.497),(.512,.248,.242),scarlet if key=='F-09' else oak)
        ball((1.32,0,.46),(.249,.199,.23),wood,5)
        for j in [-1,1]:
            beam((1.38,.128*j,.476),(1.44,.326*j,.749),.083,ivory,5,.006)
            for i in [-1,1]:beam((.899+i*.253,.143*j,.453),(.87+i*.31,.164*j,0),.087,wood)
        flag(.247,.173,.584,.668,green,.51)
        if key=='F-09':fire(.39,-.293,.624,.556)
    elif key in ('F-10','E-08','E-24','B-02') or asset.endswith('_raden'):
        h,t={'F-10':(brass,green),'E-08':(wood,scarlet),'E-24':('5A6B4A',wood),'B-02':('E8B931','B01E28'),'B-06':('3B5F41','7BC950')}[key]
        tusker(h,t)
    elif key=='T-06':
        for i in range(3):
            a=2*pi*i/3
            beam((.546*cos(a),.546*sin(a),0),(.28*cos(a),.28*sin(a),.604),.073,brass)
        fire(0,0,0,.682)
        r=.396+n*.037
        lat((0,0,.26),[(0,.213),(.204,r),(.458,r),(.594,.344)],teal,10)
        cyl((0,0,.82),.405,.096,brass,10)
        cyl((0,0,.908),.361,.069,orange)
        for i in range(n):ball((-.17+.14*i,0,1.004),(.084,.086,.086),'FF9F1C',5)
        chain([(-.19,.04,.95),(-.31,.04,1.48),(.124,.04,1.58),(.254,.04,1.19),(.78,.04,1.19),(.78,.04,.665)],.048+n*.012,brass,6)
        lat((.774,0,0),[(0,.19),(.356,.249),(.56,.128),(.68,.108)],orange,7)
    elif key in ('T-07','F-13'):
        top=.701 if key=='T-07' else 1.224
        for i in range(n+1):
            z=top/(n+1)
            box((0,0,(i+.5)*z),(.877,z*.3+.72,z),teal)
            box((0,0,z*(i+.067)),(.934,.934,.072),brass)
        jewel(0,-.462,top/2,.187,orange)
        c=top+.584
        for j in range(n+1 if key=='T-07' else 3):orbiter(0,0,c,.54-.053*j,j*1.064+.156,gold if j%2 else brass,10)
        lat((0,0,c),[(-.37,.01),(0,.264),(.36,.016)],mint,5)
        if key=='F-13':
            beam((-.31,-.29,c-.147),(.814,-.287,c+.297),.118,wood,7,.158)
            beam((.794,-.287,c+.288),(.868,-.287,c+.315),.178,brass,7)
    elif key in ('T-08','S-02'):
        special=key=='S-02'
        a,b=('3C8C7E',snow) if special else (silver,blue)
        tent(a,b,1 if special else n,special)
        flag(-.32,.17,.479,1.108,a if special else b,.73)
        for j in [-1,1]:
            spear((j*.661,-.54,0),(j*.721,-.54,.821))
        if special:sub((.591,-.414,.241),.677,rockets,0,0,0,1+n)
        for i in range(1 if special else min(2,n)):
            x=-.461+.832*i
            cyl((x,-.79,0),.137,.323,a if special else iron,6,.097)
            cyl((x,-.79,.311),.088,.154,skin,6)
            cyl((x,-.79,.421),.13,.172,b,6,.027)
            beam((x-.106,-.808,.237),(x+.126,-.811,.35),.044,brass)
            spear((x+.186,-.81,0),(x+.186,-.81,.547))
    elif key=='T-09':
        for i in range(3):
            box((0,0,.078+.153*i),(1.51-.167*i,1.43-.147*i,.151),silver if i%2==0 else blue)
        for j in [-1,1]:
            for i in [-1,1]:cyl((i*.448,j*.431,.443),.068,.947,silver,6)
        for i in range(n):
            cyl((0,0,1.344+.143*i),.854-.138*i,.245,blue,8,.459-.13*i)
            cyl((0,0,1.339+.143*i),.856-.138*i,.049,silver,8)
        coin(0,-.371,.898,.288+n*.038,silver)
        chain([(.139,-.419,1.2),(-.107,-.419,.874),(.107,-.419,.944),(-.133,-.419,.57)],.05,purple)
    elif key=='F-11':
        box((-.263,0,.438),(1.147,.733,.804),teal)
        for j in [-1,1]:box((-.263+.47*j,0,.438),(.073,.806,.849),brass)
        for i in range(n):
            y=-.254+.225*i
            chain([(-.68,y,.703),(-.68,y,1.083),(.137,y,1.083),(.17,y,.701)],.047,brass,5)
        beam((.27,0,.558),(.566,0,1.205),.222,brass,8)
        for j in [-1,1]:
            beam((.55,0,1.199),(.939,0,1.18+.139*j),.146,gold,6,.1)
            beam((.583,.109*j,1.261),(.44,.214*j,1.532),.079,brass,5,.006)
            ball((.694,.132*j,1.28),(.049,.039,.052),red,4)
        beam((.773,0,1.178),(1.31,0,1.303),.131,orange,6,.013)
    elif key=='F-12':
        for j in [-1,1]:
            chain([(.667*j,0,0),(.309*j,0,1.459),(0,0,1.669)],.067,teal,6)
        for i in range(3):
            z=.076+.52*i
            lat((0,0,z),[(0,.263),(.175,.451-.054*i),(.325,.372-.044*i),(.431,.121),(.524,.126)],purple,9)
            cyl((0,0,z+.398),.184,.075,brass)
            for j in range(n):ball((-.141+.133*j,-.41+.056*i,z+.203),(.071,.052,.079),'7BC950',4)
        for i in range(n):ball((.146*i,0,1.72+.114*i),(.14,.14,.143),'7BC950',6)
    elif key in ('F-14','E-13'):
        wheels()
        if key=='E-13':
            box((0,0,.723),(1.317,.834,.773),wood)
            for i in range(4):box((-.524+i*.354,-.334,1.184),(.179,.165,.23),oak)
            beam((0,0,1.207),(.798,0,1.451),.188,iron,7)
            shield(0,-.48,.592,iron,True)
        else:
            for j in [-1,1]:
                for x in [-.53,.53]:
                    box((x,.34*j,.812),(.081,.081,.91),oak)
                    beam((x,j*.481,1.151),(x,0,1.452),.071,brass)
                plate([(-.711,j*.49,1.14),(.711,j*.49,1.14),(.711,0,1.454),(-.711,0,1.454)],wood)
            beam((-.835,0,.74),(1.056,0,.74),.189,wood,8)
            for i in range(n):beam((.872-.17*i,0,.74),(1.018-.17*i,0,.74),.203,silver,8)
            flag(-.528,.319,.87,1.005,teal,.49)
    elif key=='F-15':
        mounted(iron,silver,blue,'spear','mask',True)
        shield(.162,-.36,1.096,blue)
        for i in range(n):beam((-.268,-.305,.75),(-.474+i*.152,-.314,.426),.079,silver)
    elif key=='F-16':
        for j in [-1,1]:
            sub((j*.37,0,0),.889,figure,silver,blue,'none',False,'fur',False)
            shield(j*.37,-.319,.78,wood)
            spear((.38*j,-.286,.224),(.488*j,-.316,1.535))
            box((.504*j,-.326,1.59),(.24,.101,.219),silver)
        flag(-.29,.19,1.104,.537+.154*n,blue,.78)
    elif key=='F-17':
        box((0,0,.103),(1.65,1.09,.198),silver)
        for j in [-1,1]:
            box((j*.5,0,.475),(.179,.524,.575),wood)
            box((j*.626,.383,.962),(.114,.135,1.557),oak)
        box((0,.382,1.746),(1.632,.173,.138),wood)
        box((0,.364,1.345),(.546,.093,.62),gold)
        jewel(0,.31,1.33,.219,red)
        box((0,0,.777),(1.563,.846,.144),wood)
        for i in range(n):box((-.39,0,.865+.068*i),(.413,.484,.063),ivory)
        box((.357,-.132,.954),(.254,.316,.212),red)
        flag(-.61,.366,1.084,.796,blue,.531)
    elif key=='F-18':
        cyl((0,0,0),.809,.241,silver,10)
        beam((0,.217,.753),(0,-.222,.753),.414,wood,10)
        beam((0,-.221,.753),(0,-.244,.753),.386,ivory,10)
        jewel(0,-.257,.753,.253,purple)
        for j in [-1,1]:
            chain([(.49*j,0,.158),(.53*j,0,1.281),(.825*j,0,1.611),(.853*j,0,1.992)],.073,oak,5)
            for i in range(n):beam((.542*j,0,1.193+i*.146),((.352-.095*i)*j,0,1.569+i*.19),.056,ivory,4,.011)
            ball((j*.542,-.064,1.103),(.149,.109,.168),snow)
            for k in [-1,1]:box((j*.542+.063*k,-.163,1.14),(.055,.036,.064),ink)
            chain([(.622*j,-.192,.224),(.763*j,-.194,.551),(.665*j,-.199,.508),(.794*j,-.195,.83)],.036,purple)

def extended():
    advanced()
    if not vertices:others()
    assert vertices,key


def cross(x,y,z,h):
    box((x,y,z),(.082,.052,.404),h)
    box((x,y,z+.048),(.311,.056,.081),h)
def quiver(x,y,z,h):
    beam((x,y,z),(x-.137,y,z+.437),.108,h,6)
    for i in range(3):
        beam((x-.119,y,z+.302),(x-.303+i*.098,y,z+.736),.026,brass,3)
def crown(h):
    for j in range(5):
        a=2*pi*j/5
        beam((.24*cos(a),.24*sin(a),1.461),(.32*cos(a),.32*sin(a),1.763),.089,h,4,.009)
def trumpet(x,y,z):
    chain([(x,y,z),(x+.103,y,z+.164),(x+.287,y,z+.257)],.053,brass,5)
    beam((x+.275,y,z+.239),(x+.484,y,z+.296),.055,gold,6,.173)
def sailboat():
    large=key=='B-05'
    hull=[(-.98,0),(-.674,-.31),(.629,-.31),(1.032,0),(.629,.31),(-.674,.31)]
    rings([[(x*s,y*s,z+max(0,abs(x)-.67)*.57) for x,y in hull] for s,z in [(.71,0),(1,.364),(1.015,.441)]],wood)
    for j in [-1,1]:
        chain([(-1,0,.641),(-.674,j*.314,.441),(.623,j*.314,.441),(1.04,0,.653)],.044,brass)
        for i in range(4):beam((-.41+i*.269,j*.27,.434),(-.645+i*.269,j*.61,.076),.027,oak,4)
    for x in ([-.499,.142] if large else [0]):
        z=1.655+x*.472
        cyl((x,0,.398),.043,z-.39,wood,6)
        if large:
            for i in range(4):
                bottom=.642+i*(z-.642)/4
                top=bottom+(z-.642)/4
                offset=.116 if level==1 else .434
                left=V((x-.308,-.15,bottom));right=V((x+.301,.064,bottom))
                bulge=V((x,-offset,bottom))
                delta=V((0,0,top-bottom))
                for a,b in [(left,bulge),(bulge,right)]:plate([a,b,b+delta,a+delta],'1B3B6F' if i%2==0 else 'E63946')
                beam(left,right,.023,brass)
            flag(x,0,z-.041,.18,red,.396)
        else:
            plate([(x,0,.534),(x,0,z),(-.794,-.056,.614)],'4A4E54')
            plate([(x+.044,0,.503),(.601,0,.51),(x+.044,0,1.29)],ivory)
            flag(0,0,z-.22,.334,scarlet,.405)
    if large:
        sub((.487,-.089,.507),.42,figure,'1B3B6F','E63946','dual',False,'straw')
        if level==2:orbiter(.064,-.215,.987,.944,.441,red)
def elite_base():
    cyl((0,0,-.119),.746,.094,scarlet,16)
    cyl((0,0,-.026),.776,.038,gold,16)
def hero_set(h,t):
    config={
        'H-03':('none','cap'),'H-04':('none','fur'),'H-05':('spear','fur'),
        'H-06':('sword','cap'),'H-07':('spear','cap'),'H-09':('bow','fur'),
        'H-10':('bow','cap'),'H-11':('none','mask'),'H-12':('sword','straw'),'H-13':('none','cap')}
    gear,helmet=config[key]
    figure(h,t,gear,False,helmet)
    if key=='H-03':
        cyl((.432,-.32,.3),.042,1.46,brass,6)
        ball((.432,-.32,1.761),(.213,.204,.212),iron)
        fire(.432,-.32,1.781,.521)
        ball((-.374,.108,.814),(.186,.172,.249),teal)
        cyl((-.374,.108,1.039),.086,.172,gold,6)
    elif key in ('H-04','H-06'):
        box((.406,.252,.81),(.537,.079,.59),ivory if key=='H-04' else gold)
        for i in [-1,1]:beam((.104,.243,.81+i*.279),(.707,.243,.81+i*.279),.053,t,6)
        jewel(.467,.201,.79,.157,green)
        if key=='H-04':
            beam((.118,-.309,.76),(1.073,-.309,1.28),.114,brass,8)
            beam((.91,-.309,1.184),(1.045,-.309,1.267),.139,red,7)
    elif key=='H-05':
        shield(.058,-.433,.813,blue)
        ball((-.146,-.279,1.078),(.235,.18,.125),snow)
    elif key=='H-07':
        flag(-.262,.094,.47,1.713,scarlet,1.025)
    elif key=='H-09':
        for j in [-1,1]:quiver(-.197,.176*j,.587,wood)
        ball((-.143,-.297,1.226),(.154,.1,.154),oak)
        beam((-.08,-.289,1.244),(.134,-.301,1.211),.052,brass,4,.005)
    elif key=='H-10':
        for i in range(5):
            a=i*.524-1.048
            beam((.314*cos(a),.314*sin(a),1),(.341*cos(a),.341*sin(a),.757+.089*abs(a)),.059,ivory,4,.002)
    elif key=='H-11':
        flag(.382,.252,.421,1.693,red,.779)
        beam((.364,-.322,.621),(.498,-.322,1.409),.051,wood)
        box((.505,-.322,1.478),(.418,.255,.26),brass)
        jewel(.505,-.459,1.478,.107,red)
    elif key=='H-12':
        shield(-.15,-.388,.741,wood)
        cyl((.414,.296,.539),.048,.743,oak)
        fire(.414,.296,1.268,.624)
    elif key=='H-13':
        trumpet(.318,-.299,1.037)
        shield(.086,-.392,.854,h)
        crown(snow)
def soldiers(h,t):
    if key in ['E-07','E-09']:
        figure(h,t,'javelin' if key=='E-07' else 'bow')
        cyl((0,0,1.41),.324,.112,ivory)
        quiver(-.214,-.164,.49,wood)
    if key=='E-10':
        mounted(wood,h,t,'spear')
        flag(-.384,.17,.89,1.137,h,.523)
        beam((1.01,-.248,1.576),(1.179,-.249,1.719),.06,silver,4,.005)
    if key=='E-11':
        figure(h,blue,'none',False,'mask',False)
        shield(.198,-.396,.723,h,True)
        cross(.195,-.521,.723,ice)
    if key=='E-12':
        mounted(iron,h,t,'sword','mask')
        cross(-.114,-.324,.699,snow)
    if key=='E-14':
        figure(h,ivory,'none')
        cyl((0,0,1.521),.248,.468,snow,7,.152)
        cyl((.39,-.316,.17),.043,1.693,gold,6)
        chain([(.524,-.32,2.137),(.397,-.32,2.039),(.254,-.32,2.101),(.231,-.32,2.22),(.296,-.32,2.301)],.062,gold)
        orbiter(0,0,2.173,.342,0,gold,10)
    if key=='E-15':
        figure(h,t,'none',False,'fur')
        beam((.028,-.304,.219),(.67,-.304,1.603),.059,wood)
        box((.721,-.304,1.527),(.479,.104,.244),silver)
        beam((.909,-.304,1.319),(.909,-.304,1.76),.081,snow)
    if key=='E-16':
        figure(h,silver,'sword',False,'mask')
        shield(-.061,-.414,.786,wood)
    if key=='E-17':
        mounted(iron,h,scarlet,'spear','mask')
        for j in [-1,1]:
            beam((-.291,j*.189,1.03),(-.51,j*.248,2.334),.057,wood)
            for i in range(4):beam((-.33-i*.042,j*.214,1.32+i*.213),(-.853+i*.038,j*.251,1.593+i*.231),.095,t,3,.009)
    if key=='E-18':
        sub((0,0,-.143),1,figure,h,t,'crossbow',False,'mask',False)
        box((.327,-.303,.761),(.381,.19,.137),silver)
        beam((.607,-.807,.837),(.607,.237,.837),.047,iron)
    if key=='E-19':
        mounted(h,iron,ice,'knife','hood')
        for j in [-1,1]:beam((.808,.068*j,1.03),(.864,.089*j,.871),.041,ivory,3,.003)
    if key=='E-20':
        mounted(iron,h,t,'spear','mask',True)
        shield(.182,-.451,1.124,scarlet,True)
        cross(.182,-.569,1.124,snow)
        cross(-.044,-.076,2.047,brass)
    if key=='E-21':
        figure(h,t,'sword',False,'straw')
        for j in [-1,1]:
            for i in range(3):box((0,.302*j,.929-.093*i),(.439,.187,.076),t if i==1 else h)
    if key=='E-23':
        figure(h,t,'knife',False,'straw')
        shield(.021,-.41,.735,'5A6B4A')
    if key=='E-25':mounted(wood,h,t,'bow','cap',False,True)
    if key=='E-26':
        mounted(iron,h,scarlet,'spear','mask',True)
        shield(.143,-.386,1.168,h)
        beam((.79,-.251,1.49),(1.19,-.251,1.703),.072,gold,5,.004)
def sovereign(h,t):
    if key=='B-03':
        box((0,0,.488),(1.849,.643,.974),iron)
        for j in [-1,1]:
            box((j*.705,0,.875),(.479,.761,1.749),h)
            for k in range(3):box((j*.705,0,.403+k*.548),(.52,.807,.071),t)
            for i in [-1,1]:box((j*.707+i*.167,-.314,1.819),(.116,.137,.227),brass)
            beam((j*.704,-.361,1.09),(j*.704,-.623,1.109),.149,brass,7)
            box((j*(.194 if level==1 else .421),-.411,.493),(.377 if level==1 else .148,.123,.992),wood)
        first=len(vertices)
        sub((0,0,1),.651,figure,h,gold,'none')
        for p in vertices[first:]:p.x,p.y=p.y,-p.x
        if level==1:
            orbiter(0,-.544,.702,.606,pi/2,t,14)
            jewel(0,-.622,.688,.397,t)
        else:
            for j in range(5):ball((j*.307-.611,-.51,.076),(.131,.112,.091),silver,4)
    if key=='B-04':
        figure(h,t,'sword',False,'mask')
        crown(gold)
        cross(0,-.312,.776,t)
        trumpet(.376,.238,.819)
        if level==2:
            for i in range(7):beam((i*.244-.771,-.597,.013),(i*.313-.898,-.568,.688+.449*abs(i-3)/3),.132,ice,5,.006)
    if asset.endswith('_tran'):
        figure(h,wood,'sword',False,'straw')
        shield(0,-.43,.8,green)
        for i in range(3 if level==1 else 7):
            x=i*.231-(.23 if level==1 else .69)
            beam((x,-.58,0),(x+.204,-.58,.535 if level==1 else .973),.109,wood,5,.005)
            if level==2:ball((x,-.674,.126),(.184,.117,.16),ice,4)
    if key=='B-07':
        mounted(snow,h,t,'sword','mask',True)
        shield(.186,-.422,1.172,brass)
        ball((.174,-.543,1.193),(.169,.105,.151),gold)
        for i in [-1,1]:box((.169+.081*i,-.631,1.225),(.033,.032,.045),ink)
        if level==2:
            ball((-.706,.197,1.528),(.511,.23,.45),brass)
            for j in [-1,1]:beam((-.577,.24*j,1.779),(-.529,.287*j,2.093),.127,gold,5,.028)
        if level==3:
            for j in range(3):beam((-.15,.13,1.268),(-1.381,.217,1.032+.276*j),.124,red,4,.012)
def camp():
    sub((0,0,0),2.527,tent,ivory,red,3)
    for i in [-1,1]:
        sub((3.435*i,.916,0),1.612,tent,snow,red,2)
        fire(2.341*i,-1.734,0,1.44)
        sub((3.337*i,-2.251,0),1.016,horse,wood,green)
        cyl((3.69*i,-2.429,0),.071,1.063,wood)
        for j in range(3):box((i*(2.711+.387*j),-.603,.236),(.39,.451,.467),oak if j!=1 else wood)
    sub((-1.91,2.784,0),1.485,tent,ivory,blue,1)
    flag(-1.8,-.267,0,4.114,snow,1.593)
    for i in range(5):beam((-1.963-i*.189,-.267,3.563),(-2.223-i*.207,-.296,2.401),.084,snow)
    for i in range(5):spear((1.056+.198*i,-2.069,0),(1.133+.196*i,-2.069,1.352))
    box((1.512,-2.069,.641),(1.267,.092,.132),wood)
def others():
    h,t=cards[key][3][:2]
    if key.startswith('H'):hero_set(h,t)
    if key in ['E-22','B-05']:sailboat()
    elif key.startswith('E'):soldiers(h,t)
    elif key.startswith('B'):sovereign(h,t)
    elif key=='C-01':camp()


fine_cards={'T-02','T-04','F-01','F-03','F-04','F-05','F-06','F-13','F-16','F-17','S-02','E-08','E-20','E-24','E-26','E-10','B-02','B-06','B-07'}
def details():
    global joint
    n=(level-1)%3+1
    if key.startswith('H') and key!='H-02':
        joint='Body'
        for j in range(3):
            r=.242+j*.023
            for i in range(-2,3):
                a=i*.494
                x=r*math.cos(a);y=r*math.sin(a)
                plate([(x+.014,y-.047,.687+j*.078),(x+.014,y+.047,.687+j*.078),(x+.034,y+.043,.749+j*.078),(x+.034,y-.043,.749+j*.078)],gold if i==0 else oak if key=='H-10' else silver)
        joint='Head'
        for side in [-1,1]:
            beam((.13,.22*side,1.39),(.181,.241*side,1.103),.061,brass)
        jewel(0,-.319,1.48,.064,gold)
        if key=='H-01':
            for j in [-1,1]:ball((0,j*.301,1.035),(.192,.144,.105),snow,5)
        joint='Root'
    if key in ('T-02','F-03'):
        for i in range(n):coin(-.224+i*.222,-.466,.347,.087)
        if n>1:beam((-.44,-.336,.615),(.44,-.336,.615),.044,wood)
        if n>2:flag(.451,.28,.471,.603,red,.399)
        if key=='F-03':
            for j in [-1,1]:
                beam((-.883,.405*j,.465),(-.45,.405*j,1.04),.071,brass)
                box((-.606,j*.431,.723),(.424,.089,.29),wood)
                jewel(-.606,j*.49,.723,.127,gold)
            beam((-.034,-.425,1.145),(-.698,-.425,.727),.085,oak)
            beam((-.034,.425,1.145),(-.698,.425,.727),.085,oak)
    if key=='T-04' and n>1:
        for i in range(n):jewel(.302+i*.093,-.243,.823+.067*i,.079,brass)
    if key=='F-01':
        z=1.02+n*.26
        chain([(-.41,-.538,.424),(0,-.529,z*.614),(.41,-.538,.424)],.041,gold)
        shield(0,-.508,.49,blue)
        for i in range(n):cyl((-.365+i*.362,-.381,z+.196),.074,.271,brass,5,.007)
    if key=='F-04':
        for i in range(n):
            x=-.485+i*.398
            coin(x,-.476,.338,.098)
        for i in range(n-1):
            beam((-.213+.19*i,0,.761+.19*i),(-.155+.19*i,0,.819+.19*i),.419,iron,10)
        box((-.412,.275,.492),(.47,.294,.261),wood)
    if key=='F-05':
        for i in range(n):
            coin(-.22+.218*i,-.644,.346,.094)
            box((-.46+.422*i,.23,1.437),(.249,.359,.075),red)
    if key=='F-06':
        for i in range(n):coin(.471+.133*i,-.654,.451,.086,brass)
        if n>1:flag(-.604,-.432,.229,.798+.1*n,red,.443)
    if key=='F-13':
        for i in range(n):
            coin(0,-.471,.221+.364*i,.128)
            box((0,0,.056+.375*i),(.979,.978,.046),gold)
    if key=='F-16':
        for j in [-1,1]:
            for i in range(n):
                jewel(.37*j-.122+i*.121,-.433,.831,.063,blue)
            if n==3:cross(.37*j,-.464,.781,gold)
    if key=='F-17':
        box((0,0,.118),(1.733,1.191,.145),silver)
        for i in range(n):
            x=-.403+i*.361
            coin(x,-.46,.731,.101,brass)
            plate([(x,-.25,1.048+i*.101),(x+.236,-.25,1.104+i*.101),(x+.182,-.246,1.23+i*.101),(x-.05,-.245,1.177+i*.101)],ivory)
    if key in ('E-08','E-20','E-24','E-26','B-02','B-07') or asset.endswith('_raden'):
        elite_base()
    if key=='E-10':
        for i in [-1,1]:
            plate([(-.58,.126,1.877),(-.55+i*.11,.119,1.955),(-.608+i*.146,.118,1.965),(-.65,.117,1.912)],gold)
    if asset.endswith('_raden'):
        for i in range(-2,3):
            beam((-.15,.1,2.284),(-.145+i*.187,.11,2.774-.071*abs(i)),.072,green if i%2 else gold,4,.011)
    if key=='B-02' and level==2:
        for j in [-1,1]:
            plate([(-.571,j*.389,1.144),(-1.213,j*.542,1.031),(-1.048,j*.545,.817),(-1.213,j*.528,.642),(-.569,j*.42,.756)],'B01E28')

def attach_rig(ob,center,factor):
    arm=bpy.data.armatures.new('Warrior')
    rig=bpy.data.objects.new('Warrior',arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bones={}
    def add_bone(name,up,pivot):
        bone=arm.edit_bones.new(name)
        p=V(pivot)/.28
        if name!='Root' and key=='H-02':p=V((-.05,0,.56))+.79*p
        bone.head=(p-center)*factor if name!='Root' else V((0,0,0))
        bone.tail=bone.head+Z*.056
        if up:bone.parent=bones[up]
        bones[name]=bone
    add_bone('Root',None,(0,0,0))
    add_bone('Body','Root',(0,0,.188))
    add_bone('Head','Body',(0,0,.332))
    add_bone('Cloak','Body',(-.028,0,.292))
    for side in [-1,1]:
        s=str(side)
        add_bone('Leg'+s,'Root',(0,.036*side,.134))
        add_bone('Boot'+s,'Leg'+s,(0,.045*side,.049))
        add_bone('Arm'+s,'Body',(0,.074*side,.262))
        add_bone('Hand'+s,'Arm'+s,(.092,.09*side,.244))
    add_bone('Weapon','Hand-1',(.101,-.07,.264))
    bpy.ops.object.mode_set(mode='OBJECT')
    for name in bones:
        g=ob.vertex_groups.new(name=name)
        indices=[i for i,j in enumerate(groups) if j==name]
        if indices:g.add(indices,1,'REPLACE')
    ob.modifiers.new('Rig','ARMATURE').object=rig
    ob.parent=rig
    bpy.context.view_layer.objects.active=ob
    bpy.context.view_layer.update()


finish_cards={'T-06','T-07','T-09','F-01','F-02','F-07','F-08','F-11','F-12','F-13','F-14','F-15','F-17','F-18','E-06','E-11','E-13','E-14','E-19','E-21','E-22','E-23','B-01','B-03','B-04','B-05','B-06','B-07','C-01','H-03','H-06','H-09','H-11','H-12','H-13'}
def polish():
    global joint
    n=(level-1)%3+1
    if key not in finish_cards:return
    if key=='T-06':
        for j in [-1,1]:
            chain([(.32*j,-.096,.624),(.563*j,-.108,.72),(.555*j,-.116,.51),(.38*j,-.106,.524)],.038,brass)
        coin(0,-.506,.572,.142,brass)
        jewel(0,-.536,.572,.079,orange)
        for j in range(n):
            cyl((.78,0,.106+.098*j),.262,.036,brass)
    if key in ('T-07','F-13'):
        for j in [-1,1]:
            for i in [-1,1]:
                x,y=.434*j,.425*i
                cyl((x,y,.026),.058,.708 if key=='T-07' else 1.21,brass,5)
                cyl((x,y,.734 if key=='T-07' else 1.234),.081,.146,gold,5,.004)
        for i in range(n):jewel(.451,-.259+.258*i,.39,.091,orange)
    if key=='T-09':
        for j in [-1,1]:
            flag(.443*j,.301,.553,.568+.104*n,blue,.44)
            for k in range(n):cyl((.445*j,-.432,.61+.182*k),.092,.049,gold,6)
        for j in range(3):box((0,-.689-.091*j,.336-.107*j),(.692,.262,.111),silver)
        cyl((0,0,1.491+.145*n),.164,.33,purple,6,.012)
    if key=='F-01':
        for j in [-1,1]:
            for k in range(n):jewel(.425*j,-.433,1.069+.253*k,.081,gold)
        beam((-.431,-.092,1.255+.26*n),(-.46,-.118,1.658+.26*n),.07,brass)
    if key in ('F-02','F-07','F-08','F-15','B-01','B-07'):
        for j in [-1,1]:
            chain([(.823,.128*j,1.086),(.35,.25*j,.76),(.128,.277*j,1.146)],.016,brass,3)
            for i in range(n):
                x=-.29+.133*i
                plate([(x-.06,.282*j,.588),(x+.061,.282*j,.588),(x,.287*j,.396)],gold)
            beam((.137,.208*j,1.094),(.241,.297*j,.711),.106,iron)
            box((.312,.293*j,.717),(.201,.129,.082),wood)
        if key=='F-02':
            quiver(-.314,-.174,.931,wood)
        if key=='F-08':
            for i in range(2):
                plate([(-.18,.008,1.75-i*.078),(-.42,.07,1.72-i*.085),(-.799,.017,1.894-i*.133),(-.53,.065,1.709-i*.104)],green)
        if key=='F-15':
            beam((-.13,-.367,1.287),(1.429,-.367,1.323),.043,brass)
            beam((1.392,-.367,1.323),(1.729,-.367,1.323),.091,silver,5,.003)
        if key=='B-01':
            beam((.267,-.267,1.312),(.758,-.268,1.589),.085,snow,4,.068)
            beam((.739,-.268,1.58),(.887,-.269,1.856),.073,ice,4,.003)
            for j in [-1,1]:
                box((.124,.078*j,1.568),(.049,.11,.041),red if level==2 else ink)
        if key=='B-07' and level==2:
            for j in range(6):
                a=j*pi/3
                beam((-.706+.35*cos(a),.19,1.528+.299*sin(a)),(-.706+.613*cos(a),.19,1.528+.593*sin(a)),.124,gold,4,.008)
    if key=='F-11':
        for j in range(n):
            x=-.543+.277*j
            jewel(x,-.373,.43,.131,gold)
            jewel(x,-.375,.43,.059,orange)
        chain([(-.725,-.403,.121),(-.725,-.403,.762),(.193,-.403,.762),(.193,-.403,.121),(-.725,-.403,.121)],.037,brass)
        for i in range(3):
            beam((.423+i*.071,-.138,1.268),(.245+i*.106,-.13,1.46),.051,red,4,.007)
    if key=='F-12':
        for j in [-1,1]:
            chain([(.641*j,0,.012),(.677*j,-.37,.033),(.446*j,-.379,.033)],.066,brass)
        for i in range(n):
            cyl((0,0,.031+.529*i),.261,.069,brass,8)
    if key=='F-14':
        for j in [-1,1]:
            for i in range(n):
                x=-.466+.389*i
                beam((x,j*.487,1.143),(x,0,1.455),.049,teal)
            chain([(-.362,.129*j,1.248),(-.361,.202*j,.71),(-.352,.004,.566)],.025,brass)
    if key=='F-17':
        for j in [-1,1]:
            for i in range(2):
                box((.61*j,-.45,.37+.16*i),(.106,.083,.179),silver)
            chain([(.51*j,.298,1.704),(.285*j,.209,1.197),(.111*j,.127,1.074)],.021,gold)
        cyl((.36,-.134,1.041),.077,.143,gold)
        for i in range(3):box((-.021,-.601-.089*i,.263-.081*i),(.869,.228,.092),silver)
    if key=='F-18':
        chain([(-.15,-.273,.974),(.13,-.273,.792),(-.064,-.273,.773),(.129,-.273,.562)],.04,gold)
        for j in [-1,1]:
            for i in range(n):
                beam((.546*j,0,.644+i*.123),(.988*j,-.029,.831+i*.19),.062,ivory,4,.008)
    if key=='E-06':
        for i in range(2):box((.256,.094*(-1)**i,1.225),(.042,.076,.024),ice)
        beam((.341,.29,.76),(.937,.294,.482),.078,silver,4,.003)
    if key in ('E-11','E-23'):
        for x in [-.192,.192]:
            for z in [-.163,.163]:coin(x+(.198 if key=='E-11' else 0),-.542,.732+z,.041)
    if key=='E-13':
        for i in range(4):
            box((-.433+i*.302,-.426,.883),(.142,.035,.215),ink)
            box((-.433+i*.302,-.439,.921),(.118,.034,.033),oak)
        flag(-.211,.184,1.042,.652,scarlet,.406)
    if key=='E-14':orbiter(0,0,2.181,.409,0,ivory,10)
    if key=='E-19':
        for j in [-1,1]:
            beam((.459,j*.177,1.141),(.383,j*.242,1.535),.098,ice,3,.004)
    if key=='E-21':
        for i in [-1,1]:beam((.232,.072*i,1.427),(.278,.423*i,1.754),.079,brass,4,.004)
        for j in range(3):box((.169,-.22,.424+.076*j),(.224,.062,.044),scarlet)
    if key in ('E-22','B-05'):
        for j in range(4):
            box((-.531+.308*j,-.321,.352),(.168,.039,.061),gold)
        beam((.831,0,.462),(1.169,0,.88),.084,brass,5,.02)
    if key=='B-03':
        for j in [-1,1]:
            for i in range(3):
                box((.699*j,-.409,.191+i*.558),(.149,.044,.24),wood)
                jewel(.698*j,-.439,.189+i*.554,.066,brass)
    if key=='B-04':
        for j in [-1,1]:
            for i in range(3):box((0,j*.319,.899-.089*i),(.34,.121,.073),silver)
        cross(.154,-.267,1.426,red)
    if asset.endswith('_tran'):
        for j in [-1,1]:beam((-.051,.299*j,1.37),(-.41,.449*j,.487),.116,green)
    if key=='C-01':
        for j in [-1,1]:
            for i in range(4):
                cyl((j*(.628+i*1.282),3.48,0),1.21,1.237+.962*(i%2),'B79B6E',7,.104)
        for i in range(7):box((-.03,-2.131-i*.291,.023),(.948,.242,.045),red if i%2==1 else brass)
    if key.startswith('H'):
        joint='Weapon'
        if key=='H-03':cyl((.43,-.319,1.67),.179,.091,orange)
        if key=='H-09':
            for j in range(3):beam((-.166,-.283,1.164),(-.537,-.389,1.193+.093*j),.062,ivory,3,.005)
        if key=='H-06':cyl((.551,.246,.688),.059,.514,green)
        if key=='H-11':shield(.228,.271,.733,brass)
        if key=='H-12':beam((-.147,-.348,1.389),(-.29,-.381,.632),.078,wood)
        if key=='H-13':fire(-.216,.221,1.122,.411)
        joint='Root'


# Small raised enamel work. Keep each ornamental unit intact at the triangle ceiling.
def rosette(x,y,z,r,h,t,count=8):
    for i in range(count):
        a=2*pi*i/count
        def p(d,b):return (x+d*r*cos(a+b),y,z+d*r*sin(a+b))
        plate([p(.22,0),p(.56,-2.6/count),p(1,0),p(.56,2.6/count)],h if i%2 else t)
    jewel(x,y-.004,z,r*.245,gold)
def lames(h,t,rows=3):
    for side in [-1,1]:
        for i in range(rows):
            z=.339+i*.079
            r=.323-.018*i
            for j in range(5):
                a=(j+.5)*.61
                def p(angle,d,u):
                    return d*cos(angle),side*d*sin(angle),z+u
                plate([p(a-.275,r,0),p(a,r+.012,-.039),p(a+.275,r,0),
                       p(a+.26,r-.004,.069),p(a-.26,r-.004,.069)],
                      t if (i+j)%4==0 else h)
def plumes(h,t,n=3):
    for i in range(n):
        a=(i-(n-1)/2)*.16
        b=1.825+.096*(i%2)
        add([(0,0,1.603),(-.244,a,b),(-.507,a*1.2,b+.032),(-.754,a*1.35,b-.16),
             (-.252,a,b-.12),(-.449,a*1.2,b-.084),(-.395,a+.052,b-.049)],
            [(0,1,6,4),(1,2,6),(2,3,6),(3,5,6),(4,6,5)],[h,t,h,h,t])
def mantle(h,t):
    for j in [-1,1]:
        for i in range(3):
            y=(.364+.018*i)*j
            z=.82+.066*i
            plate([(-.187,y,z+.068),(.159,y,z+.064),(.207,y,z-.037),
                   (0,y+j*.05,z-.097),(-.202,y,z-.042)],h if i%2 else t)
        for i in range(4):
            a=(i+.55)*pi/4
            x=.145*cos(a)
            y=j*(.29+.146*sin(a))
            plate([(x-.058,y,1.067),(x+.063,y,1.071),(x+.022,y+.055*j,.884-.053*(i%2))],h)
def horse_livery(h,t,n):
    for j in [-1,1]:
        for i in range(4):
            x=-.416+i*.152
            plate([(x,.28*j,.723),(x+.142,.28*j,.723),(x+.126,.307*j,.532),
                   (x+.068,.31*j,.464-.057*(i%2)),(x,.301*j,.538)],t if i%2 else h)
            jewel(x+.066,.316*j,.604,.036,gold)
        for i in range(n):
            x=.225+i*.101
            z=.896+i*.106
            plate([(x,.25*j,z+.119),(x+.235,.239*j,z+.033),(x+.25,.241*j,z-.13),
                   (x+.13,.254*j,z-.073),(x-.021,.254*j,z-.05)],gold if i==1 else h)
        plate([(.411,j*.071,1.269),(.265,j*.087,1.265),(.436,j*.103,1.451+n*.062),(.553,j*.073,1.29)],t)
def cavalry(h,t,n):
    horse_livery(h,t,n)
    for j in [-1,1]:
        for i in range(3):
            x=.399+i*.099
            z=1.045+i*.088
            beam((x,.17*j,z),(x+.06,.223*j,z-.122),.044,gold,3,.006)
        for i in range(n):
            x=-.446+i*.158
            beam((x,j*.279,.557),(x-.033,.32*j,.297),.042,t,4,.006)
        beam((.48,j*.146,1.255),(.665,j*.135,1.341),.057,brass,4,.021)
        beam((.827,j*.115,1.087),(.25,j*.302,1.201),.013,t,3)
    beam((.593,0,1.388),(.82,0,1.137),.093,h,5,.044)
    sub((-.05,0,.56),.79,mantle,h,t)
def hero_work(h,t,room):
    global joint
    joint='Body'
    if key=='H-02':
        joint='Root'
        horse_livery('2C3E50',mint,1)
        joint='Head'
        sub((-.05,0,.56),.79,plumes,ink,mint,2)
    else:
        mantle(snow if key in ('H-01','H-05') else h,gold)
        joint='Head'
        if key=='H-01':
            for j in [-1,1]:
                beam((-.125,.16*j,1.593),(-.183,.213*j,1.831),.08,snow,4,.003)
            plumes(snow,ivory,2)
        if key=='H-03':
            plumes(teal,gold)
            joint='Weapon'
            for j in [-1,1]:
                beam((.439+.075*j,-.318,1.834),(.443+.225*j,-.323,2.121),.068,'FF9F1C',5,.004)
            rosette(.432,-.535,1.753,.141,orange,gold)
        if key=='H-04':
            cyl((0,0,1.602),.168,.103,red,8,.052)
            joint='Weapon'
            beam((1.041,-.309,1.267),(1.081,-.309,1.289),.089,ink,7)
            for i in range(3):
                beam((.317+i*.165,-.309,.868+i*.09),(.348+i*.165,-.309,.886+i*.09),.13,gold,6)
        if key=='H-05':
            plumes(snow,blue,3)
            joint='Weapon'
            rosette(.058,-.553,.813,.244,snow,blue,10)
            for j in range(5):
                beam((-.193+j*.061,-.41,1.093),(-.289+j*.079,-.459,.964),.056,snow,3,.002)
        if key in ('H-06','H-04'):
            joint='Weapon'
            rosette(.398,.197,.809,.211,green if key=='H-06' else blue,gold)
            for j in range(3):box((.215+j*.065,.203,.807),(.017,.015,.268),wood)
        if key=='H-07':
            plumes(red,gold,4)
            joint='Weapon'
            rosette(-.667,-.005,1.946,.174,gold,brass)
            for i in range(3):
                beam((-.261,.097,1.787+i*.143),(-1.141-i*.137,.124,1.558+i*.195),.061,red,4,.008)
            beam((.827,-.325,1.144),(.688,-.313,.808),.062,red,4,.006)
        if key=='H-08':
            plumes(red,orange,3)
            joint='Weapon'
            cyl((.502,-.301,.886),.19,.041,gold,8)
            for i in range(7):box((-.542+.026*i,.074,1.694-i*.172),(.123 if i%2 else .074,.024,.028),ink)
            rosette(.502,-.521,.754,.131,brass,orange,6)
        if key=='H-09':
            joint='Weapon'
            jewel(-.074,-.396,1.272,.027,ink)
            for i in range(4):
                beam((-.178,-.338,1.237),(-.512-.108*i,-.491,1.122+.116*i),.083,wood if i%2 else ivory,3,.004)
        if key=='H-10':
            plumes(wood,ivory,2)
            for j in [-1,1]:
                beam((-.127,.144*j,1.55),(-.426,.228*j,1.79),.088,ivory,5,.005)
            joint='Body'
            quiver(-.239,.191,.507,wood)
        if key=='H-11':
            plumes(red,gold)
            joint='Weapon'
            for i in [-1,1]:
                beam((.696,-.322,1.478),(.783,-.322,1.478+i*.089),.12,gold,5,.059)
            rosette(.505,-.47,1.478,.122,red,gold)
        if key=='H-12':
            joint='Weapon'
            rosette(-.15,-.509,.741,.247,green,brass,10)
            joint='Cloak'
            for j in range(7):beam((-.177+.048*j,-.389,.978),(-.372+.071*j,-.432,.579+.092*(j%2)),.044,oak,3,.003)
        if key=='H-13':
            plumes(snow,teal,3)
            joint='Weapon'
            rosette(.086,-.519,.854,.246,teal,gold,12)
        joint='Body'
        if room()>=90:lames(h,t)
        elif room()>=30:lames(h,t,1)
    joint='Root'


def valance(r,z,h,t,n=10):
    for i in range(n):
        a=2*pi*i/n
        def p(delta,d,u):return (d*cos(a+delta*pi/n),d*sin(a+delta*pi/n),z+u)
        plate([p(0,r,0),p(2,r,0),p(1,r*.986,-.146)],h if i%2 else t)
        plate([p(.65,r*.997,-.022),p(1.35,r*.997,-.022),p(1,r,-.081)],gold)
def brocade(h,t,n):
    valance(.751,.706,h,t)
    for i in range(10):
        a=2*pi*(i+.5)/10
        def p(d,x,z):return d*cos(a)-x*sin(a),d*sin(a)+x*cos(a),z
        if i!=7:
            for j in range(n):
                x=(j-(n-1)/2)*.126
                plate([p(.72,x-.062,.312),p(.735,x,.189),p(.72,x+.062,.312),p(.711,x,.443)],t)
                plate([p(.732,x-.031,.312),p(.741,x,.248),p(.732,x+.031,.312),p(.725,x,.371)],gold)
        plate([p(.662,-.075,.774),p(.662,.075,.774),p(.125,0,1.042)],t)
def wagon(n):
    for j in [-1,1]:
        for x in [-.49,.49]:
            y=j*.539
            for i in range(8):
                a=i*pi/4
                def p(r,d):return (x+r*cos(a+d),y,.215+r*sin(a+d))
                plate([p(.062,-.17),p(.175,-.116),p(.175,.116),p(.062,.17)],brass if i%2 else iron)
        beam((-.758,j*.441,.39),(.761,j*.441,.39),.041,brass)
def fortress(z,n):
    for j in [-1,1]:
        for i in range(n):
            for x in [-.208,0,.208]:
                y=j*(.56-.18*(i+.53)/n)
                box((x,y,z*(i+.53)/n),(.116,.035,.196),ink)
                jewel(x,y+.023*j,z*(i+.53)/n,.058,orange)
        for x in [-.388,.388]:
            box((x,j*.348,z+.302),(.213,.214,.078),brass)
            cyl((x,j*.348,z+.344),.133,.235,gold,4,.005)
            beam((x,j*.34,z-.168),(x*1.396,j*.48,z+.043),.046,scarlet)
        box((.515*j,0,z+.109),(.092,.917,.179),red)
        for i in range(5):box((.511*j,-.424+i*.212,z+.214),(.136,.143,.111),brass)
    for i in range(n):
        beam((-.21,-.111,z+.721+.105*i),(.716,-.111,z+.721+.105*i),.022,wood,3)
        beam((.71,-.111,z+.721+.105*i),(.889,-.111,z+.721+.105*i),.069,gold,3,.004)
    box((.04,-.118,z+.33),(.261,.312,.479),wood)
    box((.04,-.118,z+.561),(.424,.382,.077),gold)
def arsenal(n):
    wagon(n)
    if key in ('T-02','F-03'):
        for j in [-1,1]:
            beam((0,.439*j,1.115),(-.604,.363*j,.52),.021,ivory,3)
            beam((0,.439*j,1.115),(.604,.363*j,.52),.021,ivory,3)
            rosette(0,.481*j,1.116,.123,brass,red,6)
            if key=='F-03':
                for i in range(n):
                    x=-.745+i*.138
                    box((x,j*.486,.715),(.051,.043,.356),brass)
                chain([(-.53,.26*j,.853),(-.157,.26*j,1.286),(.68,.082*j,1.549)],.033,iron)
                beam((-.713,.276*j,.629),(.794,.282*j,.629),.052,wood)
    if key=='F-04':
        for j in [-1,1]:
            beam((-.141,.314*j,.59),(.169,.314*j,.917),.146,iron,7)
            beam((-.072,.315*j,.761),(-.072,.48*j,.761),.201,teal,8)
            rosette(-.072,.485*j,.761,.183,gold,brass)
            for i in range(n):
                x=.212+i*.094
                beam((x,.376*j,.988+x),(x+.084,.374*j,.922+x),.044,brass)
        beam((.556,0,1.522),(.639,0,1.607),.297,gold,12)
        beam((.638,0,1.606),(.653,0,1.621),.221,ink,12)
        beam((.651,0,1.619),(.661,0,1.629),.113,orange,8)
        for i in range(n):
            box((-.539,.241,.68+i*.107),(.386,.282,.097),oak)
            box((-.539,.241,.695+i*.107),(.105,.293,.063),scarlet)
    if key in ('T-05','F-09'):
        for j in [-1,1]:
            jewel(1.384,.205*j,.485,.045,ink)
            plate([(.582,.232*j,.566),(1.036,.232*j,.571),(1.111,.263*j,.342),(.827,.264*j,.19),(.61,.249*j,.28)],brass)
            jewel(.822,.274*j,.434,.12,red if key=='F-09' else green)
            if key=='F-09':
                for k in range(n+1):
                    beam((.651+.109*k,.189*j,.598),(.499+.121*k,.246*j,.899),.095,orange,5,.005)
                beam((.541,.214*j,.54),(-.496,.288*j,.861),.057,brass)
                beam((-.636,.29*j,.406),(.127,.291*j,1.166),.073,wood)
    if key=='F-14':
        for j in [-1,1]:
            for i in range(7):
                x=-.63+i*.202
                beam((x,.492*j,1.153),(x,0,1.475),.032,oak)
                plate([(x-.088,j*.486,1.136),(x+.088,j*.486,1.136),(x,j*.496,.934)],teal if i%2 else brass)
            for x in [-.543,.55]:
                box((x,.337*j,.926),(.136,.149,.122),silver)
                beam((x,.32*j,.44),(-x,.32*j,1.06),.046,brass)
                beam((x,.309*j,1.171),(x,0,.739),.033,iron)
        beam((1,0,.74),(1.194,0,.74),.211,iron,8,.119)
        beam((1.18,0,.74),(1.329,0,.74),.129,silver,5,.004)
def structures(n,room):
    if key in ('T-01','F-01'):
        z=.57+n*.26+(.45 if key=='F-01' else 0)
        if key=='F-01':fortress(z,n)
        for j in [-1,1]:
            for i in range(n):
                a=(i+.25)/n;b=(i+.77)/n
                plate([(j*(.567-.18*a),-.251,a*z),(j*(.567-.18*a),.251,a*z),(j*(.567-.18*b),0,b*z)],red if i%2==0 else gold)
                plate([(j*(.572-.18*a),-.138,a*z),(j*(.572-.18*a),.138,a*z),(j*(.572-.18*b),0,b*z-.072)],iron)
                jewel(.216*j,-.57+.157*a,a*z,.068,brass)
            beam((.45*j,-.407,z+.17),(.45*j,.404,z+.17),.04,brass)
        if key=='T-01' and room()>=32:
            beam((-.39,.23,z+.504),(.056,.23,z+1),.043,oak)
            for j in [-1,1]:jewel(j*.381,-.481,z+.136,.078,red)
    if key in ('T-03','T-08','S-02'):
        h,t=cards[key][3][:2]
        if key=='T-03':
            brocade(gold,red,n)
            for j in [-1,1]:beam((.31*j,-.756,.622),(.416*j,-.832,.109),.039,gold)
        else:
            valance(.748,.709,h,t)
            if room()>=24:
                for i in range(8):
                    a=i*pi/4
                    x=.737*cos(a);y=.737*sin(a)
                    plate([(x-.058*sin(a),y+.058*cos(a),.588),(x+.058*sin(a),y-.058*cos(a),.588),(1.05*x,1.05*y,.12)],t)
    if key=='T-06':
        for i in range(10):
            a=i*pi/5
            def p(r,d,z):return r*cos(a+d),r*sin(a+d),z
            r=.402+n*.037
            plate([p(r,-.256,.683),p(r,.256,.683),p(r+.021,0,.457)],gold)
            plate([p(r+.019,-.113,.655),p(r+.019,.113,.655),p(r+.035,0,.556)],orange)
    if key in ('F-05','F-06'):
        for j in [-1,1]:
            for i in range(6):
                x=-.89+.353*i
                cyl((x,.6*j,.431),.062,.117,gold if i%2 else red,4,.009)
        if key=='F-05':
            for j in [-1,1]:
                beam((.468*j,.403,.666),(.782*j,.4,1.327),.056,brass)
                beam((.126*j,.349,1.517),(.791*j,.423,1.318),.096,red)
                beam((.474*j,.369,.771),(.607,-.055,.759),.018,ivory)
            rosette(0,.206,1.092,.164,wood,red)
            for i in range(n+1):
                x=-.511+i*.311
                box((x,.131,1.388),(.253,.432,.086),scarlet)
                plate([(x-.119,-.096,1.388),(x+.119,-.096,1.388),(x,-.104,1.244)],gold)
        else:
            beam((.597,.234,.105),(.597,.234,.91),.039,oak)
            rosette(.597,.176,.752,.135,brass,red)
            for x in [-.58,-.11,.36]:
                for j in [-1,1]:beam((x+.139,-.426,.364),(x+.141+.111*j,-.457,.42),.051,brass,3,.007)
    if key in ('T-07','F-13'):
        z=.701 if key=='T-07' else 1.224
        for j in [-1,1]:
            for i in range(n+1):
                b=z*i/(n+1)+.067
                for x in [-.244,0,.244]:
                    plate([(x-.108,.46*j,b),(x+.108,.46*j,b),(x,.46*j,b+z/(n+1)*.61)],brass)
            if key=='F-13':
                for x in [-.319,.319]:
                    box((x,.448*j,.623),(.059,.062,1.182),brass)
                for i in range(3):
                    rosette(.025,.491*j,.192+.378*i,.128,ice,brass)
                beam((.46*j,.318,1.165),(.512*j,.247,1.913),.062,gold,5,.009)
        for i in range(8):
            a=i*pi/4
            cyl((.388*cos(a),.388*sin(a),z),.063,.164,orange if i%2 else brass,5,.007)
        if key=='F-13':beam((.861,-.287,1.539+.584),(.894,-.287,1.552+.584),.13,ice,7)
    if key in ('T-09','F-18'):
        z=1.344 if key=='T-09' else .753
        if key=='T-09':
            valance(.865,z,blue,purple,8)
            for j in [-1,1]:
                box((j*.448,-.432,.55),(.207,.207,.17),blue)
                box((j*.448,-.432,1.246),(.241,.241,.121),brass)
                beam((j*.448,-.432,.916),(j*.143,-.432,1.35),.065,blue)
            rosette(0,-.411,.898,.294,purple,silver)
        else:
            rosette(0,-.264,.753,.355,purple,brass,12)
            for i in range(12):
                a=i*pi/6
                x=.644*cos(a);y=.644*sin(a)
                cyl((x,y,.224),.097,.099,blue,5,.061)
                cyl((x,y,.31),.074,.091+.056*n,purple,4,.005)
            for j in [-1,1]:
                for i in range(4):
                    beam((j*.86,0,1.671+i*.068),(j*(1.017+i*.061),-.088,1.79+i*.104),.039,snow,4,.003)
                beam((.839*j,0,1.769),(.882*j,-.085,.939),.021,gold,3)
                beam((.882*j,-.085,.939),(.891*j,-.109,.624),.093,purple,5,.011)


    if key=='F-11':
        for j in [-1,1]:
            for i in range(4):
                x=.26+.071*i
                beam((x,.174*j,.641+i*.153),(x-.142,.206*j,.805+i*.153),.094,gold,5,.008)
                beam((.582+i*.085,.097*j,1.274),(.613+i*.085,.089*j,1.175),.035,snow,4,.003)
            chain([(.28,j*.27,.481),(.551,j*.29,.551),(.626,j*.193,.992)],.045,brass,6)
            beam((.58,.12*j,1.344),(.274,.31*j,1.574),.074,gold,5,.014)
            for i in range(n):
                x=-.599+i*.314
                beam((x,.352*j,.114),(x,.352*j,.827),.052,brass)
                beam((x,.368*j,.171),(x,.415*j,.029),.077,iron)
            beam((-.154,.24*j,.809),(-.191,.396*j,1.321),.027,brass)
            plate([(-.191,.396*j,1.321),(-.682,.396*j,1.242),(-.531,.396*j,1.111),(-.183,.396*j,1.06)],teal)
        for i in range(n+1):
            beam((.874,0,1.171),(1.348+.081*i,0,1.149+.114*i),.077,'FF9F1C',5,.004)
    if key=='F-12':
        cyl((0,0,.004),.652,.076,teal,8)
        for i in range(3):
            valance(.471-.054*i,.342+.52*i,brass,teal,8)
            for j in [-1,1]:
                beam((.39*j,0,.331+i*.51),(.364*j,-.32,.629+i*.518),.029,brass)
                beam((.364*j,-.32,.629+i*.518),(.36*j,0,.919+i*.461),.026,teal)
        for j in [-1,1]:
            beam((j*.467,-.257,0),(j*.233,-.146,1.506),.033,teal,5)
            beam((j*.467,-.257,0),(j*.393,-.195,.366),.089,brass,6,.041)
        for i in range(n):
            a=i*2.29
            ball((.281*cos(a),.221*sin(a),1.866+i*.103),(.084,.071,.095),'7BC950',5)
    if key=='F-17':
        for j in [-1,1]:
            for i in range(3):
                box((.623*j,.391,.51+.457*i),(.193,.202,.083),brass)
                box((.553*j,-.413,.338+i*.165),(.132,.078,.087),blue)
            beam((.652*j,.387,1.436),(.331*j,.388,1.796),.052,brass)
            beam((.736*j,.426,1.837),(0,.421,2.147),.079,blue)
            chain([(.636*j,.323,1.699),(.655*j,.201,1.363),(.661*j,.141,1.051)],.026,brass)
            cyl((.661*j,.141,.973),.094,.206,red,6,.133)
            cyl((.661*j,.141,1.16),.144,.072,gold,6,.044)
            for i in range(n):
                x=.211*j+.128*i*j
                plate([(x-.09,.337,1.866),(x+.091,.337,1.866),(x,.337,1.677)],gold)
        rosette(0,.283,1.343,.236,red,brass)
        for i in range(4):box((-.326+i*.062,-.258,.912),(.026,.027,.097),red)
        box((0,-.443,.692),(1.537,.049,.082),blue)
        for j in range(7):jewel(-.593+.198*j,-.471,.695,.056,gold)
    if key=='S-01':
        for i in range(4):
            for j in [-1,1]:
                for k in ([-1,0,1] if i%2 else [-.5,.5]):
                    box((.31*k,j*(.532-.031*i),.081+.156*i),(.255-.023*i,.021,.11),wood if (i+k)%2 else oak)
        cyl((0,0,.626 if n==1 else 1.386),.473,.123,iron,8,.401)
        if n==1:
            for j in [-1,1]:
                for k in [-1,1]:
                    cyl((j*.415,k*.42,0),.089,.796,brass,5,.064)
                    cyl((j*.415,k*.42,.787),.104,.149,red,5,.004)
        else:rosette(0,-.543,.908,.141,red,gold)
def howdah(h,t,n):
    r=.613+.052*n
    sub((-.16,0,0),1,valance,r+.022,2.099,h,t,8)
    for j in [-1,1]:
        rosette(-.191,.504*j,.858,.226,t,gold)
        for i in range(5):
            x=-.69+.184*i
            plate([(x,.485*j,.778),(x+.163,.485*j,.778),(x+.08,.503*j,.476+.054*(i%2))],gold if i%2 else t)
            plate([(x,.446*j,1.335),(x+.183,.446*j,1.335),(x+.089,.474*j,1.125)],t)
        for i in range(3):
            x=.755+i*.106
            beam((x,.17*j,1.094-i*.086),(x+.092,.277*j,1.045-i*.086),.064,brass,3,.003)
        if key in ('F-10','E-24') or asset.endswith('_raden'):
            for i in range(3):
                beam((.624,.123*j,1.435),(.476-.097*i,.211*j,1.682+i*.078),.073,t if i%2 else gold,4,.007)
        if key=='F-10':
            for i in range(n):beam((-.549+.31*i,.397*j,1.434),(-.532+.31*i,.42*j,1.666),.037,brass,4,.005)
    if key=='F-10':
        chain([(-.051,-.138,1.622),(.525,-.189,1.836),(.539,-.191,1.747)],.03,brass)
def ocean():
    for j in [-1,1]:
        for i in range(6):
            x=-.598+i*.213
            plate([(x,.316*j,.368),(x+.21,.316*j,.368),(x+.11,.31*j,.117)],red if i%2 else ivory)
        for i in range(3):
            x=-.541+i*.417
            beam((x,.303*j,.449),(x,.307*j,.572),.033,wood)
        beam((-.662,.313*j,.564),(.561,.313*j,.564),.026,brass)
        for x in ((-.499,.142) if key=='B-05' else (0,)):
            z=1.655+x*.472
            beam((x,.015*j,z),(.701*j,.263*j,.445),.012,ivory,3)
            if j==-1 and key=='B-05':
                rosette(x,-(.172 if level==1 else .456),.496+z*.415,.174,ivory,gold,9)
    if key=='E-22':
        rosette(-.267,-.069,.814,.161,red,ivory)
        for i in range(4):beam((-.043,0,.673+i*.135),(-.637+.092*i,-.053,.697+i*.136),.012,oak,3)
    else:
        beam((.958,0,.639),(1.261,0,.818),.075,brass,5,.024)
        flag(-.72,.09,.441,.471,'1B3B6F',.41)
def bosses(h,t):
    if key=='B-03':
        for j in [-1,1]:
            for k in range(3):
                z=.193+k*.556
                for i in [-1,1]:
                    box((.699*j+i*.114,-.409,z),(.045,.041,.264),brass)
                    beam((.699*j+i*.121,-.411,z+.109),(.699*j,-.421,z+.219),.031,gold)
                jewel(.699*j,-.427,z+.187,.047,red)
            cyl((.701*j,0,1.743),.232,.282,brass,8,.061)
            cyl((.701*j,0,2.01),.071,.182,gold,5,.006)
            flag(.811*j,.201,1.263,.753,h,.486)
        if level==1:rosette(0,-.639,.701,.558,brass,h,16)
        else:
            for i in [-1,1]:fire(.37*i,-.382,.1,.573)
    if key=='B-04':
        mantle(snow,red)
        lames(silver,red)
        for j in [-1,1]:
            for i in range(4):
                beam((-.066,.295*j,1.017),(-.68-.076*i,.48*j,.696-.092*i),.105,snow,4,.008)
            beam((.271,.14*j,1.463),(.297,.153*j,1.835),.044,gold)
            box((.292,.155*j,1.732),(.042,.231,.057),gold)
            box((.259,.107*j,1.125),(.042,.049,.149),gold)
            flag(-.355,.375*j,.114,1.618,red,.604)
            cross(-.581,.375*j-.068,1.58,snow)
        for i in range(4):
            beam((.513+.103*i,-.319,1.059+i*.132),(.591+.103*i,-.324,1.064+i*.132),.037,ice,3,.005)
        if level==2:
            for i in range(5):beam((-.57+.285*i,.159,0),(-.751+.411*i,.214,.626+.277*abs(i-2)),.144,ice,5,.006)
    if key=='B-07':
        for j in [-1,1]:
            beam((.174+j*.103,-.592,1.27),(.174+.179*j,-.562,1.434),.063,brass,4,.009)
        for i in range(10):
            a=i*pi/5
            x=.174+.152*cos(a);z=1.193+.137*sin(a)
            plate([(x-.046*sin(a),-.591,z+.046*cos(a)),(x+.046*sin(a),-.591,z-.046*cos(a)),(x+.142*cos(a),-.604,z+.142*sin(a))],gold if i%2 else brass)
        jewel(.174,-.658,1.175,.049,ink)
    if key=='B-01':
        sub((-.05,0,.56),.79,plumes,green,snow,4)
        for j in [-1,1]:
            for i in range(4):
                beam((.16,.09*j,1.528),(.148-i*.078,.173*j,1.21),.047,silver,4,.008)
    if asset.endswith('_tran'):
        mantle(green,h)
        lames(h,oak)
        rosette(0,-.558,.8,.244,gold,'7BC950',10)
        for i in range(11):
            a=i*.553
            beam((.461*cos(a),.461*sin(a),1.403),(.068*cos(a),.068*sin(a),1.611),.016,brass,3)
        for j in [-1,1]:
            for i in range(8):
                beam((-.113,.245*j,1.009),(-.711+.097*i,.46*j,.423+.074*(i%3)),.052,green if i%2 else wood,3,.006)
        for j in range(3 if level==1 else 7):
            x=j*.231-(.23 if level==1 else .69)
            beam((x+.083,-.58,.247),(x+.094,-.58,.291),.085,brass,5,.075)
        flag(-.279,.223,.283,1.458,h,.622)
def refine(cap):
    global joint
    n=(level-1)%3+1
    h,t=cards[key][3][:2]
    def room():return cap-sum(len(f)-2 for f in polygons)
    if key[0]=='H':hero_work(h,t,room)
    if key[0] in 'TFS':structures(n,room)
    if key in ('F-02','F-07','F-08','F-15','B-01','B-07'):
        cavalry(h,t,n if key[0]=='F' else 1)
        if key=='F-08':sub((-.05,0,.56),.79,plumes,green,'C9182B',n+1)
        if key=='F-07':sub((-.05,0,.56),.79,plumes,mint,green,n+1)
        if key=='F-15':
            rosette(.162,-.479,1.096,.247,'E0E5EB',blue,10)
            for i in range(n):beam((.93+.097*i,-.367,1.327),(.82+.091*i,-.379,1.11),.054,blue,3,.006)
    if key=='T-04':
        horse_livery(brass,green,n)
        for j in [-1,1]:
            plate([(.121,.143*j,1.763),(.261,.171*j,1.808),(.385+.084*n,.136*j,1.909),(.234,.167*j,1.894)],mint)
        for i in range(n):
            plate([(-.167,-.263,1.296),(.086,-.237,1.291+i*.045),(.147,-.249,1.345+i*.039)],mint)
    if key in ('T-02','T-05','F-03','F-04','F-09','F-14','E-13'):arsenal(n)
    if key=='F-16':
        for j in [-1,1]:
            rosette(.37*j,-.449,.78,.256,blue,silver,9)
            sub((j*.37,0,0),.889,mantle,silver,blue)
            for i in range(n):
                beam((j*.511,-.346,1.65),(.651*j,-.357,1.459+.076*i),.057,silver,4,.011)
    if key in ('E-08','E-24','B-02','F-10') or asset.endswith('_raden'):
        howdah(h,t,n)
    if key in ('B-05','E-22'):ocean()
    if key[0]=='B':bosses(h,t)
    if key[0]=='E':
        if key in ('E-04','E-05','E-10','E-12','E-17','E-19','E-20','E-25','E-26'):
            horse_livery(h,t,1)
            if room()>=40:sub((-.05,0,.56),.79,mantle,h,t)
            if key in ('E-20','E-26'):sub((-.05,0,.56),.79,plumes,scarlet,gold,3)
        elif key not in ('E-08','E-13','E-22','E-24'):
            if key=='E-11':rosette(.198,-.518,.723,.252,ice,brass)
            if key=='E-16':rosette(-.061,-.531,.786,.227,brass,silver)
            if key=='E-23':rosette(.021,-.533,.735,.231,wood,brass)
            sub((0,0,-.143 if key=='E-18' else 0),1,mantle,h,t)
            if room()>=90:sub((0,0,-.143 if key=='E-18' else 0),1,lames,h,t)
            if key in ('E-01','E-03','E-18'):quiver(-.203,.223,.46,wood)
            if key in ('E-02','E-15'):shield(-.024,-.426,.737,wood)
            if key in ('E-06','E-09','E-21'):plumes(t,h)
            if key in ('E-07','E-09'):
                cyl((0,0,1.518),.286,.069,ivory,8,.225)
                for j in range(3):plate([(-.205,.066,1.49),(-.763,.093,1.42-.12*j),(-.534,.061,1.325-.121*j)],ivory)
    if key=='C-01':
        sub((0,0,0),2.527,brocade,gold,red,3)
        for j in [-1,1]:
            sub((3.435*j,.916,0),1.612,brocade,red,brass,2)
            sub((3.337*j,-2.251,0),1.016,horse_livery,green,gold,2)
            flag(3.078*j,.189,0,2.776,red,.98)
            for i in range(4):
                x=j*(2.626+i*.317)
                box((x,-.61,.501),(.128,.497,.074),brass)
    assert room()>=0,(key,level,room())
if __name__=='__main__':build()
