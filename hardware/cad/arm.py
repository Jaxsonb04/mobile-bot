# Own arm body around six STS3215 servos. SO-101 joint layout and link lengths. mm, SO-101 base frame at zero pose.
import cadquery as cq,numpy as np, math, numpy as np
PAN=(38.8,0,62.4); LIFT=(69.2,0,116.6); ELB=(97.2,0,229.2); WR=(232.1,0,234.4); ROLLZ=234.4; GR=(316.6,0,255.5); TIP=(391.4,0,226.5)
JOINTS=[('shoulder_pan',PAN,(0,0,-1)),('shoulder_lift',LIFT,(0,1,0)),('elbow_flex',ELB,(0,1,0)),('wrist_flex',WR,(0,1,0)),('wrist_roll',(293.2,0,ROLLZ),(-1,0,0)),('gripper',GR,(0,-1,0))]
A=[]   # (name, link index 0..6, material, solid)
def add(n,l,m,w): A.append((n,l,m,w))
def tryfillet(w,sel,rs):
    for r in rs:
        try:
            q=w.edges(sel).fillet(r) if sel else w.edges().fillet(r)
            if q.val().isValid(): return q
        except Exception: pass
    print('fillet failed',sel); return w
def ycyl(x,z,r,y0,y1): return cq.Workplane('XZ',origin=(0,0,0)).center(x,z).circle(r).extrude(-(y1-y0)).translate((0,y0,0))
def hull2(x0,r0,x1,r1): # tangent hull of two circles on the s axis, XZ plane
    d=x1-x0; a=math.acos((r0-r1)/d); c,s=math.cos(a),math.sin(a)
    return cq.Workplane('XZ').moveTo(x0+r0*c,r0*s).lineTo(x1+r1*c,r1*s).threePointArc((x1+r1,0),(x1+r1*c,-r1*s)).lineTo(x0+r0*c,-r0*s).threePointArc((x0-r0,0),(x0+r0*c,r0*s)).close()
def link(L,r0=20,r1=19,wo=30.5,wi=22.6,s0=50,s1=78):
    side=hull2(0,r0,L,r1).extrude(80,both=True)
    top=(cq.Workplane('XY',origin=(0,0,-60)).moveTo(-40,-wo).lineTo(s0,-wo).spline([(s1,-wi)],tangents=[(1,0),(1,0)],includeCurrent=True).lineTo(L+40,-wi).lineTo(L+40,wi).lineTo(s1,wi).spline([(s0,wo)],tangents=[(-1,0),(-1,0)],includeCurrent=True).lineTo(-40,wo).close().extrude(120))
    b=side.intersect(top)
    b=tryfillet(b,None,(5,4,3,2))
    b=b.cut(cq.Workplane('XY').box(100,2*23.6,100).translate((-50+23.5,0,0)))
    return b
def place(w,o,ang): return w.rotate((0,0,0),(0,1,0),-ang).translate(o)
def caps(n,l,o,wo=30.5,r=14.5):
    for sg in(-1,1):
        y0,y1=(wo-.4,wo+1.5) if sg>0 else(-wo-1.5,-wo+.4)
        ring=ycyl(o[0],o[2],r+2.4,y0,y1).cut(ycyl(o[0],o[2],r,y0-1,y1+1)); add(n+' ring',l,'orange',ring)
        c=ycyl(o[0],o[2],r-.3,y0,y1+ (0.6 if sg>0 else 0)) if sg>0 else ycyl(o[0],o[2],r-.3,y0-.6,y1)
        add(n+' cap',l,'graphite',c)
def split(n,l,w,L,o,ang): # white link with a graphite joint end
    k=cq.Workplane('XY').box(200,120,120).translate((L-25+100,0,0)); g=cq.Workplane('XY').box(1.0,120,120).translate((L-25.5,0,0))
    add(n,l,'white',place(w.cut(k).cut(g),o,ang)); add(n+' joint end',l,'graphite',place(w.intersect(k),o,ang))
# 0 pod (fixed)
# Shoulder mount: leans the whole arm 45 degrees forward. Drawn standing on its pod (robot coordinates, left arm), then turned into arm coordinates.
LEAN=45; COLLAR=(95.,100.,335.); POD=(75.,100.)
def mount(y=100): # arm coordinates -> robot coordinates, 4x4
    t=math.radians(LEAN);c,s=math.cos(t),math.sin(t);R=np.array([[c,0,s],[0,1,0],[-s,0,c]]);M=np.eye(4);M[:3,:3]=R;M[:3,3]=np.array([COLLAR[0],y,COLLAR[2]])-R@np.array(PAN);return M
def to_robot(w,y=100): return w.translate(tuple(-v for v in PAN)).rotate((0,0,0),(0,1,0),LEAN).translate((COLLAR[0],y,COLLAR[2]))
def to_arm(w,y=100): return w.translate((-COLLAR[0],-y,-COLLAR[2])).rotate((0,0,0),(0,1,0),-LEAN).translate(PAN)
def _env(g): # outer envelope shrunk by g
    q=cq.Workplane('XY',origin=(*POD,296.2)).circle(47-g).extrude(15.8).union(cq.Workplane('XY').sphere(47-g).translate((*POD,312)))
    cone=cq.Workplane('XZ').moveTo(0,-48+g).lineTo(46.6-g,-48+g).spline([(43.5-g,-18),(42.5-g,.6)],includeCurrent=True).lineTo(0,.6).close().revolve(360,(0,0,0),(0,1,0))
    q=q.union(cone.rotate((0,0,0),(0,1,0),LEAN).translate(COLLAR))
    q=q.cut(cq.Workplane('XY').box(300,300,100).translate((0,0,50.6)).rotate((0,0,0),(0,1,0),LEAN).translate(COLLAR))  # nothing above the collar
    return q.cut(cq.Workplane('XY').box(300,300,100).translate((*POD,246.2)))
_out=_env(0)
# hollow: G mm walls, a floor that bolts to the pod, a 9 mm collar plate that holds the servo. Cut in two simple pieces, then checked.
G=4.; FLOOR=9.
def _trim(w): # keep the cavity above the floor and under the collar plate
    w=w.cut(cq.Workplane('XY').box(400,400,100).translate((*POD,296.2+FLOOR-50)))
    return w.cut(cq.Workplane('XY').box(400,400,200).translate((0,0,-8.4+100)).rotate((0,0,0),(0,1,0),LEAN).translate(COLLAR))
_c1=_trim(cq.Workplane('XY',origin=(*POD,290)).circle(47-G).extrude(22).union(cq.Workplane('XY').sphere(47-G).translate((*POD,312))))
_c2=_trim(cq.Workplane('XZ').moveTo(0,-48+G).lineTo(46.6-G,-48+G).lineTo(43-G,-18).lineTo(42.5-G,.6).lineTo(0,.6).close().revolve(360,(0,0,0),(0,1,0)).rotate((0,0,0),(0,1,0),LEAN).translate(COLLAR))
_m=_out.cut(_c1).cut(_c2)
_m=_m.cut(to_robot(cq.Workplane('XY').box(46.0,25.4,45).translate((26.3,0,48.5))))          # servo slot, drops in from the collar
for dx,dy in((-31,-14),(-31,14),(24,-28),(24,28)): _m=_m.cut(cq.Workplane('XY',origin=(POD[0]+dx,POD[1]+dy,290)).circle(1.7).extrude(20))   # M3 screws into the pod
_m=_m.cut(cq.Workplane('XY',origin=(POD[0]+4,POD[1],290)).circle(10).extrude(20))                # servo and camera cables
_m=_m.cut(cq.Workplane('YZ',origin=(20,POD[1],313)).circle(6.5).extrude(26))                  # arm cables come in at the back
add('Shoulder mount',0,'white',to_arm(_m))
add('Shoulder ring',0,'orange',cq.Workplane('XY',origin=(PAN[0],0,63.2)).circle(40.4).extrude(2.2))
# 1 turret
tb=cq.Workplane('XY',origin=(PAN[0],0,65.8)).circle(42).extrude(8.5); tb=tryfillet(tb,'>Z',(4,3))
px,pz=PAN[0],0
d=(cq.Workplane('XZ').moveTo(px-30,70).lineTo(px-30,80).spline([(LIFT[0]-19.5,LIFT[2]+4)],tangents=[(1,.25),(.25,1)],includeCurrent=True).threePointArc((LIFT[0],LIFT[2]+20),(LIFT[0]+20,LIFT[2])).lineTo(LIFT[0]+20,86).lineTo(LIFT[0]+9,70).close().extrude(22.6,both=True))
d=tryfillet(d,None,(4,3,2)); t=tb.union(d); add('Shoulder turret',1,'graphite',t)
# 2 upper arm, 3 forearm
U=math.hypot(ELB[0]-LIFT[0],ELB[2]-LIFT[2]); ua=math.degrees(math.atan2(ELB[2]-LIFT[2],ELB[0]-LIFT[0]))
split('Upper arm',2,link(U),U,LIFT,ua); caps('Shoulder joint',2,LIFT)
F=math.hypot(WR[0]-ELB[0],WR[2]-ELB[2]); fa=math.degrees(math.atan2(WR[2]-ELB[2],WR[0]-ELB[0]))
fl=link(F,20,18.6,s0=54,s1=88)
# relief under the forearm so it can fold down over the upper arm
fl=fl.cut(cq.Workplane('XZ').moveTo(20,-40).lineTo(20,12.5).lineTo(24,10.5).lineTo(66,-20.5).lineTo(66,-40).close().extrude(23.6,both=True))
split('Forearm',3,fl,F,ELB,fa); caps('Elbow joint',3,ELB)
# 4 wrist: fork, then a housing for the roll servo standing up on the back of the hand
w=hull2(0,19,40,16).extrude(30.5,both=True)
h=cq.Workplane('XY').box(41.5,31,50).translate((43.2,0,12.0)); h=tryfillet(h,'|X',(9,7)); h=tryfillet(h,'<X or >X',(3,2))
nk=cq.Workplane('XY',origin=(0,0,-60)).moveTo(-30,-30.5).lineTo(24,-30.5).lineTo(46,-15.5).lineTo(46,15.5).lineTo(24,30.5).lineTo(-30,30.5).close().extrude(120)
w=tryfillet(w.intersect(nk),None,(4,3,2)).cut(cq.Workplane('XY').box(100,47.2,100).translate((-50+22.3,0,0))).union(h)
add('Wrist',4,'white',w.translate(WR)); caps('Wrist joint',4,WR,r=13)
add('Roll ring',4,'orange',cq.Workplane('YZ',origin=(WR[0]+63.9,0,ROLLZ)).circle(14.5).extrude(1.6))
# 5 hand: palm around the gripper servo + fixed finger + wrist camera
palm=cq.Workplane('XY').box(37,45.2,59).translate((316.6,0,241.8)); palm=tryfillet(palm,'|Y',(9,7)); palm=tryfillet(palm,None,(2.5,2)); 
add('Hand',5,'graphite',palm)
ff=(cq.Workplane('XZ').moveTo(300,213.5).lineTo(300,222).lineTo(340,224.5).lineTo(398,225.6).lineTo(399.5,223).lineTo(396,219.5).spline([(362,211),(336,202),(306,203)],includeCurrent=True).close().extrude(14,both=True)); ff=tryfillet(ff,'|Y',(1.5,1)); 
add('Fixed finger',5,'white',ff)
add('Fixed finger pad',5,'rubber',cq.Workplane('XY').box(46,22,1.8).translate((374,0,226)).rotate((374,0,226),(374,1,226),-1.1))
# 6 moving finger, closed: pad meets at z=227
mf=(cq.Workplane('XZ').moveTo(GR[0]+4,GR[2]+17).lineTo(GR[0]+14,GR[2]+14).spline([(352,262),(378,246),(397,232)],includeCurrent=True).lineTo(399.5,229.5).lineTo(398,227.9).lineTo(350,228.8).spline([(338,236),(337,248)],includeCurrent=True).lineTo(GR[0]+10,GR[2]).close().extrude(14,both=True)); mf=tryfillet(mf,'|Y',(1.5,1))
mf=mf.cut(ycyl(GR[0],GR[2],25.2,-23.6,23.6))
for sg in(-1,1):
    ck=(cq.Workplane('XZ').center(GR[0],GR[2]).circle(15.5).extrude(6.4).translate((0,(30.4 if sg>0 else -24.0),0)))
    br=cq.Workplane('XY').box(36,6.4,20).translate((GR[0]+20,sg*27.2,GR[2]-2)); mf=mf.union(ck).union(br)
mf=mf.union(cq.Workplane('XY').box(9,60.8,18).translate((GR[0]+33.5,0,GR[2]-1)))
add('Moving finger',6,'white',tryfillet(mf,'|Z',(2.5,1.5)) if False else mf)
add('Moving finger pad',6,'rubber',cq.Workplane('XY').box(46,22,1.4).translate((374,0,227.6)).rotate((374,0,227.6),(374,1,227.6),1.0))
for sg in(-1,1):
    y0,y1=(30.0,31.9) if sg>0 else(-31.9,-30.0); add('Finger joint ring',6,'orange',ycyl(GR[0],GR[2],12,y0,y1).cut(ycyl(GR[0],GR[2],9.8,y0-1,y1+1))); add('Finger joint cap',6,'graphite',ycyl(GR[0],GR[2],9.6,y0,y1))
cam=cq.Workplane('XY').box(20,34,36).edges('|Y').fillet(5); cam=tryfillet(cam,None,(1.5,1)).cut(cq.Workplane('XY').box(3,28,30).translate((9.5,0,0)))
R=lambda q:q.rotate((0,0,0),(0,1,0),-22).translate((312,0,186))
add('Wrist camera housing',5,'graphite',R(cam)); add('Wrist camera glass',5,'gloss',R(cq.Workplane('XY').box(2,27.6,29.6).translate((8.6,0,0)))); add('Wrist camera lens',5,'gloss',R(cq.Workplane('YZ',origin=(9.5,0,0)).circle(6.5).extrude(4)))
# servo bodies for the fit check: (link, centre, size along x,y,z) with the elbow servo turned to lie along the upper arm
def sbox(L,o,ang,long=45.4,th=24.8,w=35): return place(cq.Workplane('XY').box(long,w,th).translate((L-long/2+10.2,0,0)),o,ang)
SERVO=[('pan',0,cq.Workplane('XY').box(45.4,24.8,35).translate((26.3,0,44))),('lift',1,cq.Workplane('XY').box(24.8,35,45.4).translate((69.2,0,104.1))),('elbow',2,sbox(U,LIFT,ua)),('wrist',3,sbox(F,ELB,fa)),('roll',4,cq.Workplane('XY').box(39.6,24.8,45.4).translate((274.9,0,247))),('gripper',5,cq.Workplane('XY').box(24.8,35,46.7).translate((316.6,0,242)))]
def fk(q): # deg by joint name -> list of 7 4x4
    M=[np.eye(4)];
    for n,o,a in JOINTS:
        th=math.radians(q.get(n,0));k=np.array(a,float);K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]])
        Rm=np.eye(3)+math.sin(th)*K+(1-math.cos(th))*K@K; T=np.eye(4);T[:3,:3]=Rm;T[:3,3]=np.array(o)-Rm@np.array(o); M.append(M[-1]@T)
    return M
if __name__=='__main__':
    import json,os
    os.makedirs('build/armparts',exist_ok=True)
    man=[]
    for i,(n,l,m,w) in enumerate(A):
        vs=w.vals(); v=vs[0] if len(vs)==1 else cq.Compound.makeCompound(vs); fn=f'{i:03d}.stl'
        cq.exporters.export(cq.Workplane(obj=v),'build/armparts/'+fn,tolerance=.05,angularTolerance=.12); man.append(dict(name=n,link=l,mat=m,file=fn,vol=v.Volume(),valid=v.isValid(),solids=len(v.Solids())))
    json.dump(man,open('build/armparts/manifest.json','w'),indent=1)
    for x in man:
        if not x['valid'] or x['solids']!=1: print(x)
    shell={}
    for n,l,m,w in A: 
        if m in('white','graphite') and 'cap' not in n and 'camera' not in n and 'finger' not in n: shell.setdefault(l,[]).append(w)
    for n,l,b in SERVO:
        V=b.val().Volume(); inside=sum(b.intersect(w).val().Volume() if b.intersect(w).vals() else 0 for w in shell[l]); print(f'{n}: {100*inside/V:.0f}% of the servo inside its shell')
