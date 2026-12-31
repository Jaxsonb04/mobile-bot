# independent check of the shoulder mount: voxel finite elements, robot axes, screws hold the floor near each hole
import arm,cadquery as cq,numpy as np,trimesh,time
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import cg
h=2.0; t0=time.time()
m=arm._m; v,f=m.val().tessellate(.2); mesh=trimesh.Trimesh([p.toTuple() for p in v],f)
lo=mesh.bounds[0];n=np.ceil((mesh.bounds[1]-lo)/h).astype(int)
g=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3);c=lo+(g+.5)*h
from OCP.BRepClass3d import BRepClass3d_SolidClassifier
inside=np.zeros(len(c),bool)
# column ray test along z using trimesh triangles (no rtree needed)
tri=mesh.triangles
A,B,Cc=tri[:,0,:2],tri[:,1,:2],tri[:,2,:2];d=(B[:,0]-A[:,0])*(Cc[:,1]-A[:,1])-(B[:,1]-A[:,1])*(Cc[:,0]-A[:,0])
ok=abs(d)>1e-9;A,B,Cc,d,T=A[ok],B[ok],Cc[ok],d[ok],tri[ok]
I=c.reshape(*n,3)
occ=np.zeros(n,bool)
for i in range(n[0]):
    for j in range(n[1]):
        p=I[i,j,0,:2]+np.array([1.3e-4,2.7e-4])
        u=((p[0]-A[:,0])*(Cc[:,1]-A[:,1])-(p[1]-A[:,1])*(Cc[:,0]-A[:,0]))/d;w=((B[:,0]-A[:,0])*(p[1]-A[:,1])-(B[:,1]-A[:,1])*(p[0]-A[:,0]))/d
        k=(u>=0)&(w>=0)&(u+w<=1)
        z=np.sort(T[k,0,2]+u[k]*(T[k,1,2]-T[k,0,2])+w[k]*(T[k,2,2]-T[k,0,2]))
        for a,b in zip(z[::2],z[1::2]): occ[i,j]|=(I[i,j,:,2]>a)&(I[i,j,:,2]<b)
E=np.argwhere(occ);print('voxels',len(E),'vol',len(E)*h**3,'true',m.val().Volume(),round(time.time()-t0,1),'s')
nn=n+1;nid=lambda a:a[...,0]*nn[1]*nn[2]+a[...,1]*nn[2]+a[...,2]
cor=np.array([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]])
con=nid(E[:,None]+cor);used,inv=np.unique(con,return_inverse=True);con=inv.reshape(con.shape)
X=np.stack([used//(nn[1]*nn[2]),used//nn[2]%nn[1],used%nn[2]],-1)*h+lo
Em,nu=2000.,.38;D=np.zeros((6,6));D[:3,:3]=nu;D[range(3),range(3)]=1-nu;D[range(3,6),range(3,6)]=(1-2*nu)/2;D*=Em/((1+nu)*(1-2*nu))
sg=cor*2-1
def Bm(x):
    dN=np.array([[sg[a,i]*np.prod([(1+x[j]*sg[a,j]) for j in range(3) if j!=i])/8*2/h for i in range(3)] for a in range(8)]);b=np.zeros((6,24))
    for a in range(8):
        q=dN[a];b[:,3*a:3*a+3]=[[q[0],0,0],[0,q[1],0],[0,0,q[2]],[q[1],q[0],0],[0,q[2],q[1]],[q[2],0,q[0]]]
    return b
def Binc(x): # incompatible modes for bending
    b=np.zeros((6,9))
    for i in range(3):
        q=np.zeros(3);q[i]=-2*x[i]*2/h;b[:,3*i:3*i+3]=[[q[0],0,0],[0,q[1],0],[0,0,q[2]],[q[1],q[0],0],[0,q[2],q[1]],[q[2],0,q[0]]]
    return b
gp=1/3**.5;K=np.zeros((24,24));L=np.zeros((9,24));H=np.zeros((9,9));vol=(h/2)**3
for x in sg*gp:
    b,bi=Bm(x),Binc(x);K+=b.T@D@b*vol;L+=bi.T@D@b*vol;H+=bi.T@D@bi*vol
K-=L.T@np.linalg.solve(H,L)
dof=(con[:,:,None]*3+np.arange(3)).reshape(len(con),24);N=len(X)*3
Kg=coo_matrix((np.tile(K.ravel(),len(con)),(np.repeat(dof,24,1).ravel(),np.tile(dof,(1,24)).ravel())),shape=(N,N)).tocsr()
def run(rest):
    fix=np.zeros(N,bool)
    for dx,dy in((-31,-14),(-31,14),(24,-28),(24,28)):
        s=np.hypot(X[:,0]-75-dx,X[:,1]-100-dy)<3.2; s&=X[:,2]<302; fix[np.repeat(s,3)]=True
    if rest: # front half of the floor pressed on the pod cannot go down
        s=(X[:,2]<lo[2]+.1)&(X[:,0]>99); fix[np.flatnonzero(s)*3+2]=True
    P=np.array(arm.COLLAR);nz=np.array([.7071,0,.7071]);dist=(X-P)@nz;top=(dist>-1.3)
    r=X[top]-X[top].mean(0);F=np.array([0,0,-30.]);M=np.cross(P+np.array([300,0,0])-X[top].mean(0),F)
    J=np.zeros((3,3))
    for q in r: J+=np.dot(q,q)*np.eye(3)-np.outer(q,q)
    w=np.linalg.solve(J,M);fn=np.cross(w,r)+F/top.sum();b=np.zeros(N);b.reshape(-1,3)[top]=fn
    fr=~fix;A=Kg[fr][:,fr];u=np.zeros(N);x,info=cg(A,b[fr],rtol=1e-4,maxiter=6000,M=diags(1/A.diagonal()));u[fr]=x
    ue=u[dof];bc=Bm(np.zeros(3));S=ue@(D@bc).T
    far=np.ones(len(E),bool);cc=lo+(E+.5)*h
    for dx,dy in((-31,-14),(-31,14),(24,-28),(24,28)): far&=np.hypot(cc[:,0]-75-dx,cc[:,1]-100-dy)>5
    vm=np.sqrt(.5*((S[:,0]-S[:,1])**2+(S[:,1]-S[:,2])**2+(S[:,2]-S[:,0])**2)+3*(S[:,3]**2+S[:,4]**2+S[:,5]**2))
    for nm,q in(('across layers (vertical)',S[:,2]),('von Mises',vm)):
        k=np.argmax(np.where(far,q,-9));print(' rest' if rest else ' screws only',nm,'max %.1f MPa'%q[k],'at',cc[k].round(0),'99.9%% %.1f'%np.percentile(q[far],99.9),'cg',info)
    print('  collar moves %.2f mm'%np.linalg.norm(u.reshape(-1,3)[top],axis=1).max(),round(time.time()-t0,1),'s')
import sys;run(sys.argv[1]=='1')
