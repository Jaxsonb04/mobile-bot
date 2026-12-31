# Version 1 robot, styled body. mm. forward=+x, left=+y, up=+z. Every part is a named cadquery solid.
import cadquery as cq, math, json, os, sys
V=cq.Vector
P=[]                     # (name, material, solid)
def add(n,mat,wp): P.append((n,mat,wp)); return wp
def hexs(ap,z0,z1,r=28,taper=0):
    C=ap/math.cos(math.pi/6); r=min(r,ap*.3)
    # rounded hexagon wire
    w=cq.Workplane('XY',origin=(0,0,z0)).polyline([(C*math.cos(math.radians(30+60*k)),C*math.sin(math.radians(30+60*k))) for k in range(6)]).close()
    s=w.extrude(z1-z0).edges('|Z').fillet(r)
    if taper:
        s=cq.Workplane('XY',origin=(0,0,z0)).add(s.faces('<Z').wires().vals()[0]).toPending().extrude(z1-z0,taper=taper)
    return s
def flat(ang,ap,z,w,h,d,r=0,out=0):   # rounded box lying on flat `ang`, centred at height z, from ap-d to ap+out
    b=cq.Workplane('XY').box(d+out,w,h,centered=(False,True,True)).translate((ap-d,0,z))
    if r: b=b.edges('|X').fillet(r)
    return b.rotate((0,0,0),(0,0,1),ang)
def cylx(ang,r0,r1,d,z,off=0): # cylinder along the outward direction
    return cq.Workplane('YZ',origin=(r0,off,z)).circle(d/2).extrude(r1-r0).rotate((0,0,0),(0,0,1),ang)
WH=(60,180,300); FR=(0,120,240); ZW=50.8; AP=138.5
# ---- lower body
low=hexs(AP,17,122).edges('<Z').chamfer(2.4)
low=low.cut(hexs(AP-2.8,20,130,25))
for a in WH: low=low.cut(cylx(a,100,150,66,ZW))
# battery door: a full-height section of the left side that wraps the corner; the battery is 89 high and slides out along y
DX0,DX1,DZ0,DZ1=-86,9,26.6,119.4
dbox=cq.Workplane('XY').box(DX1-DX0,120,DZ1-DZ0,centered=(False,False,False)).translate((DX0,70,DZ0))
gap=cq.Workplane('XY').box(DX1-DX0+1.6,120,DZ1-DZ0+1.6,centered=(False,False,False)).translate((DX0-.8,70,DZ0-.8))
door=low.intersect(dbox); low=low.cut(gap)
door=door.cut(flat(120,AP,72,34,9,1.6,4)); add('Battery door','white',door)
add('Lower body shell','white',low)
add('Base deck','graphite',hexs(AP-3.2,20.2,26,24))
# ---- wheels
def wheel(a,i):
    core=cq.Workplane('YZ',origin=(-25.4,0,0)).circle(47).circle(12.2).extrude(50.8).edges('%CIRCLE').edges('>X or <X').chamfer(1)
    rol=[]
    prof=cq.Workplane('XY').moveTo(0,0)
    s=21.5;h=40.0;R=50.8
    pts=[]
    rr=lambda t:math.sqrt(R*R-t*t)-h
    prof=cq.Workplane('XY').moveTo(-s,0).lineTo(-s,rr(-s)).threePointArc((0,rr(0)),(s,rr(s))).lineTo(s,0).close().revolve(360,(0,0,0),(1,0,0))
    prof=prof.rotate((0,0,0),(0,0,1),90) # axis along y
    for row,x,o in((0,-12.2,0),(1,12.2,45)):
        for k in range(4):
            th=o+90*k
            pk=cq.Workplane('XY').box(23.4,45,30).translate((x,0,42)).rotate((0,0,0),(1,0,0),th); core=core.cut(pk)
            rol.append(prof.translate((x,0,h)).rotate((0,0,0),(1,0,0),th))
    face=cq.Workplane('YZ',origin=(21.4,0,0)).circle(22).extrude(4.2); core=core.cut(face)
    cap=cq.Workplane('YZ',origin=(21.4,0,0)).circle(21.6).extrude(2.6).faces('>X').edges().fillet(1.2)
    for k in range(6): cap=cap.cut(cq.Workplane('YZ',origin=(22.4,14*math.cos(k*math.pi/3),14*math.sin(k*math.pi/3))).circle(2.6).extrude(3))
    T=lambda w:w.translate((172,0,ZW)).rotate((0,0,0),(0,0,1),a)
    add(f'Omni wheel {i+1}','graphite',T(core)); add(f'Wheel cap {i+1}','orange',T(cap))
    ro=rol[0]
    c=cq.Workplane(obj=cq.Compound.makeCompound([r.val() for r in rol])); add(f'Wheel rollers {i+1}','rubber',T(c))
    hub=cq.Workplane('YZ',origin=(140.6-172,0,0)).circle(29).extrude(6).union(cq.Workplane('YZ',origin=(132.6-172,0,0)).circle(15).extrude(8.1)).union(cq.Workplane('YZ',origin=(146.6-172,0,0)).circle(12.1).extrude(10))
    add(f'Wheel hub {i+1}','orange',T(hub))
    act=cq.Workplane('YZ',origin=(85.6,0,ZW)).circle(23).extrude(44).edges('%CIRCLE').chamfer(.8)
    for x in(93,100,107,114): act=act.cut(cq.Workplane('YZ',origin=(x,0,ZW)).circle(24).circle(22.2).extrude(2))
    add(f'Wheel actuator {i+1}','black',act.rotate((0,0,0),(0,0,1),a))
    br=cq.Workplane('XY').box(6,84,94,centered=(False,True,False)).translate((129.6,0,26)).cut(cq.Workplane('YZ',origin=(120,0,ZW)).circle(17).extrude(30))
    br=br.translate((0,0,0))
    for y in(-33.5,33.5):
        br=br.union(cq.Workplane('XY').box(24,17,6,centered=(False,True,False)).translate((106,y,26))).union(cq.Workplane('XY').box(24,17,6,centered=(False,True,False)).translate((106,y,114)))
    add(f'Motor bracket {i+1}','graphite',br.rotate((0,0,0),(0,0,1),a))
for i,a in enumerate(WH): wheel(a,i)
# wheel guards: a plate on the body behind each wheel, so the gap there is 3.5 instead of 8.1
for i,a in enumerate(WH):
    g=cq.Workplane('YZ',origin=(AP,0,ZW)).circle(51).circle(31).extrude(4.6).edges('%CIRCLE and >X').chamfer(.8)
    g=g.intersect(cq.Workplane('XY').box(20,140,120,centered=(False,True,False)).translate((AP-5,0,19.6)))
    add(f'Wheel guard {i+1}','white',g.rotate((0,0,0),(0,0,1),a))
# ---- posts
for i,(x,y) in enumerate([(20,133),(20,-133),(121,69),(121,-69),(-121,69),(-121,-69)]):
    add(f'Post {i+1}','alu',cq.Workplane('XY',origin=(x,y,26)).circle(6).extrude(261.8))
PO=cq.Workplane('XY').pushPoints([(20,133),(20,-133),(121,69),(121,-69),(-121,69),(-121,-69)]).circle(6.1).extrude(400)
# ---- lidar bay
add('LiDAR deck','graphite',hexs(AP-4,120.5,126,24).edges('>Z or <Z').chamfer(.8).cut(PO))
add('Power deck','graphite',hexs(AP-4,176,181,24).edges('<Z').chamfer(.8).cut(PO))
ld=cq.Workplane('XY',origin=(0,0,126)).rect(55.6,55.6).extrude(20).edges('|Z').fillet(14).edges('>Z').fillet(2)
add('LiDAR base','black',ld); add('LiDAR head','gloss',cq.Workplane('XY',origin=(0,0,146.4)).circle(25.5).extrude(20.9).edges('>Z').fillet(3))
# ---- battery
b=cq.Workplane('XY').box(84,214,89).translate((-36,0,70.6)).edges('|Y').fillet(6); add('24 V battery','navy',b)
# two straps hold the battery down on the base deck
for i,y in enumerate((62,-62)):
    st=cq.Workplane('XY').box(87.2,25,90.8,centered=(True,True,False)).translate((-36,y,26)).edges('|Y and >Z').fillet(7.4).cut(cq.Workplane('XY').box(84.2,30,89.3).translate((-36,y,70.5)).edges('|Y').fillet(6))
    for x in(-85.6,13.6): st=st.union(cq.Workplane('XY').box(13,25,2,centered=(True,True,False)).translate((x,y,26)))
    add(f'Battery strap {i+1}','rubber',st)
    add(f'Strap buckle {i+1}','alu',cq.Workplane('XY').box(4,28,18).translate((9.7,y,84)).edges('|X').fillet(2))
# ---- upper body
up=hexs(AP,180.4,290.4,28,2.0)
up=up.edges('<Z').fillet(4).edges('>Z').fillet(6)
up=up.cut(hexs(AP-3,178,287.6,25,2.0))
apz=lambda z:AP-(z-180.4)*math.tan(math.radians(2))
def onup(a,z,w,h,d,r=0,out=0):
    b=cq.Workplane('XY').box(d+out,w,h,centered=(False,True,True)).translate((-d,0,0))
    if r: b=b.edges('|X').fillet(r)
    return b.rotate((0,0,0),(0,1,0),-2).translate((apz(z),0,z)).rotate((0,0,0),(0,0,1),a)
SH=[(75,100),(75,-100)]
for x,y in SH:
    c=cq.Workplane('XZ').moveTo(0,186).lineTo(18,186).spline([(47,232)],tangents=[(1,.12),(0,1)],includeCurrent=True).lineTo(47,296).lineTo(0,296).close().revolve(360,(0,0,0),(0,1,0)).translate((x,y,0))
    ci=cq.Workplane('XY',origin=(x,y,238)).circle(43).extrude(46); up=up.union(c.cut(ci).cut(hexs(AP-3,178,287.6,25,2.0)))
    up=up.union(cq.Workplane('XY',origin=(x,y,284)).circle(46.9).extrude(12))
    up=up.union(cq.Workplane('XZ').moveTo(46.9,258).lineTo(46.9,284.5).lineTo(30,284.5).lineTo(42.5,258).close().revolve(360,(0,0,0),(0,1,0)).translate((x,y,0)))   # gusset ring under it. 12 mm cap, also inside the body: the arm bolts to it
# each pod's 12 mm cap takes the shoulder mount: four M3 screws and a cable hole
for x,y in SH:
    up=up.cut(cq.Workplane('XY',origin=(x+4,y,270)).circle(10).extrude(30))
    for dx,dy in((-31,-14),(-31,14),(24,-28),(24,28)): up=up.cut(cq.Workplane('XY',origin=(x+dx,y+dy,270)).circle(1.35).extrude(30)).cut(cq.Workplane('XY',origin=(x+dx,y+dy,250)).circle(3.3).extrude(36))
up=up.cut(onup(0,232,104,18,12,8.6,4)); up=up.cut(onup(180,232,122,76,12,14,4))
for a in(120,240):
    for k in range(7): up=up.cut(onup(a,234,3.4,58,12,1.6,4).rotate((0,0,0),(0,0,1),-a).translate((0,(k-3)*13,0)).rotate((0,0,0),(0,0,1),a))
for a in(60,300): up=up.cut(onup(a,226,112,1.2,.9,0,4)) if False else up
up=up.cut(hexs(126.6,287,300,23).cut(cq.Workplane('XY',origin=(75,100,280)).circle(47).extrude(30)).cut(cq.Workplane('XY',origin=(75,-100,280)).circle(47).extrude(30)))
add('Upper body shell','white',up)
add('Front visor','smoke',onup(0,232,103,17,2.4,8.1,.4))
add('Status light','light',onup(0,232,82,3,0.2,1.4,1.1))
add('Rear window','smoke',onup(180,232,121,75,2.4,13.5,.4))
top=hexs(126,287.8,296,22.5).edges('>Z').fillet(1.6).cut(cq.Workplane('XY',origin=(75,100,280)).circle(47.6).extrude(30)).cut(cq.Workplane('XY',origin=(75,-100,280)).circle(47.6).extrude(30)); add('Top deck','graphite',top)
# bumpers
add('Lower bumper','rubber',cq.Workplane('XY').box(9,118,15).translate((AP+2.6,0,64)).edges('|Y or |Z').fillet(4.4) if False else cq.Workplane('XY').box(9,118,15).translate((AP+4.5,0,64)).edges('|X').fillet(7).edges('>X').fillet(3))
add('Upper bumper','rubber',cq.Workplane('XY').box(9,118,11).translate((AP-.8,0,275)).edges('|X').fillet(5).edges('>X').fillet(3))
# ---- electronics
add('DIN panel','alu',cq.Workplane('XY').box(3,190,96).translate((-22,0,231)))
add('DIN rail','alu',cq.Workplane('XY').box(7.5,186,35).translate((-27,0,236)))
op=cq.Workplane('XY').box(61.2,70,88.8).translate((-61.4,44,236)).edges('|Y').fillet(3); add('PLC, Arduino Opta','teal',op.cut(cq.Workplane('XY').box(10,72,20).translate((-92,44,274))).cut(cq.Workplane('XY').box(10,72,20).translate((-92,44,198))))
add('PLC terminals','black',cq.Workplane('XY').box(6,64,14).translate((-83.9,44,273)).union(cq.Workplane('XY').box(6,64,14).translate((-83.9,44,199))))
add('Motor relay','bone',cq.Workplane('XY').box(47,45,58).translate((-54.5,-20,236)).edges('|Y').fillet(3))
t=cq.Workplane('XY')
for k in range(7): add(f'Terminal {k+1}','orange' if k in(2,5) else 'grey',cq.Workplane('XY').box(40,5.2,44).translate((-51,-52-k*5.6,236)).edges('|Y').fillet(2))
add('Raspberry Pi 5','pcb',cq.Workplane('XY').box(85,56,1.6).translate((45,28,193)))
add('Pi connectors','alu',cq.Workplane('XY').box(20,15,15).translate((80,42,201)).union(cq.Workplane('XY').box(20,15,15).translate((80,24,201))).union(cq.Workplane('XY').box(20,15,13).translate((80,8,200))))
add('CAN board','pcbblue',cq.Workplane('XY').box(65,56,1.6).translate((35,28,208)))
for n,x,z in(('Pi 5 V supply',18,(25.4,25.4,9.5)),('Left arm supply',50,(25.4,25.4,9.5)),('Right arm supply',82,(25.4,25.4,9.5)),('12 V supply',-8,(17.8,20.3,8.8))): add(n,'pcb',cq.Workplane('XY').box(*z).translate((x,-32,187)))
for n,x in(('Left arm servo board',22),('Right arm servo board',72)): add(n,'pcbblue',cq.Workplane('XY').box(42,33,1.6).translate((x,-72,188)).union(cq.Workplane('XY').box(12,11,11).translate((x,-72,194))))
add('Motion sensor','pcb',cq.Workplane('XY').box(18,20,4).translate((-8,76,184)))
add('Main fuse box','black',cq.Workplane('XY').box(30,60,24).translate((82,0,38)).edges('|Z').fillet(3))
add('USB hub','black',cq.Workplane('XY').box(16,90,40).translate((-12.3,-50,247)).edges('|X').fillet(4))
# ---- controls
add('E-stop contacts','black',cq.Workplane('XY').box(30,30,48.7).translate((-91,-58,296-8-48.7/2)))
for n,y in(('Start contact',62),('Reset contact',34)): add(n,'black',cq.Workplane('XY',origin=(-105,y,258)).circle(8).extrude(29.6))
add('E-stop collar','yellow',cq.Workplane('XY',origin=(-91,-58,296)).circle(21).extrude(13).edges('>Z').fillet(3))
add('E-stop button','red',cq.Workplane('XY',origin=(-91,-58,309)).circle(11).extrude(8).union(cq.Workplane('XY',origin=(-91,-58,316)).circle(20).extrude(13).edges('>Z').fillet(6).edges('<Z').fillet(1.5)))
for n,y,c in(('Start button',62,'green'),('Reset button',34,'blue')):
    add(n+' ring','alu',cq.Workplane('XY',origin=(-105,y,296)).circle(11).extrude(2.6).edges('>Z').fillet(1)); add(n,c,cq.Workplane('XY',origin=(-105,y,298)).circle(7.6).extrude(3).edges('>Z').fillet(1.2))
# ---- head
bx=-46
add('Neck foot','white',cq.Workplane('XY',origin=(bx,0,296)).circle(19).workplane(offset=30).circle(10.6).loft().edges('<Z').fillet(1.5))
add('Neck ring','orange',cq.Workplane('XY',origin=(bx,0,326)).circle(10.8).extrude(2.4))
add('Neck','black',cq.Workplane('XY',origin=(bx,0,300)).circle(8.5).extrude(322))
def H(q): return q.rotate((0,0,0),(0,1,0),45).translate((bx+10,0,640))
hd=cq.Workplane('XY').box(50,104,52).edges('|X').fillet(20).edges('<X').fillet(12).edges('>X').fillet(4)
add('Head shell','white',H(hd.cut(cq.Workplane('XY').box(6,92,40).translate((24,0,0)).edges('|X').fillet(15))))
add('Head visor','gloss',H(cq.Workplane('XY').box(3.4,91.4,39.4).edges('|X').fillet(14.8).translate((23.2,0,0))))
add('Head camera lens','lens',H(cq.Workplane('YZ',origin=(24.6,0,0)).circle(8.5).extrude(1.8).edges('>X').fillet(.8)))
add('Head camera ring','alu',H(cq.Workplane('YZ',origin=(24.6,0,0)).circle(10.6).circle(8.9).extrude(1.2)))
if __name__=='__main__':
    os.makedirs('build/parts',exist_ok=True)
    for f in os.listdir('build/parts'): os.remove('build/parts/'+f)
    man=[]
    for i,(n,m,w) in enumerate(P):
        v=w.val() if w.size()==1 else cq.Compound.makeCompound(w.vals()); fn=f'{i:03d}.stl'
        cq.exporters.export(cq.Workplane(obj=v),'build/parts/'+fn,tolerance=.06,angularTolerance=.12); bb=v.BoundingBox()
        man.append(dict(name=n,mat=m,file=fn,vol=v.Volume(),bb=[round(q,1) for q in(bb.xmin,bb.xmax,bb.ymin,bb.ymax,bb.zmin,bb.zmax)]))
    json.dump(man,open('build/parts/manifest.json','w'),indent=1); print(len(man),'parts')
