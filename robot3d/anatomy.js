// Anatomy view of the two-arm mobile robot.
// Every shape comes from the robot's CAD (robot.json). Drawing style after the Anatomy skill (MIT, github.com/wheresryan22/anatomy).
// Usage: const fig = await RobotAnatomy.mount(canvas, { data:'robot.json', onReadout, onPart }); fig.view('drive'); fig.apart(0..1)
(() => {
'use strict';
const { sin, cos, PI, min, max, abs, hypot, floor, exp, sqrt, atan2 } = Math, RAD = PI / 180;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
// ---------- 4x4 matrices, column-major
const I = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; };
const T = (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
const rot = (k, a) => { const [x,y,z] = k, c = cos(a), s = sin(a), t = 1 - c; return [t*x*x+c, t*x*y+s*z, t*x*z-s*y, 0, t*x*y-s*z, t*y*y+c, t*y*z+s*x, 0, t*x*z+s*y, t*y*z-s*x, t*z*z+c, 0, 0,0,0,1]; };
const about = (p, k, a) => mul(T(...p), mul(rot(k, a), T(-p[0], -p[1], -p[2])));
const pt = (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const inv = m => { const r = [m[0],m[4],m[8],0, m[1],m[5],m[9],0, m[2],m[6],m[10],0, 0,0,0,1], p = pt(r, [m[12],m[13],m[14]]); r[12] = -p[0]; r[13] = -p[1]; r[14] = -p[2]; return r; };
// ---------- the robot's own numbers (mm, degrees), the same as in the CAD
const JOINTS = [['pan',[38.8,0,62.4],[0,0,-1]], ['lift',[69.2,0,116.6],[0,1,0]], ['elbow',[97.2,0,229.2],[0,1,0]], ['wrist',[232.1,0,234.4],[0,1,0]], ['roll',[293.2,0,234.4],[-1,0,0]], ['grip',[316.6,0,255.5],[0,-1,0]]];
const LEAN = 45, COLLAR = [95,100,335], WHEEL = [60,180,300], WR = 172, WZ = 50.8;
const ARM = [1,-1].map(s => mul(T(COLLAR[0], s*COLLAR[1], COLLAR[2]), mul(rot([0,1,0], LEAN*RAD), T(...JOINTS[0][1].map(x => -x))))); // each arm's mount leans forward
const fk = q => { const M = [I()]; JOINTS.forEach(([, o, k], i) => M.push(mul(M[i], about(o, k, q[i] * RAD)))); return M; };
const FOLD = [0,-85,44,88,0,10], SLUMP = [0,-40,60,60,0,10];
// pick-up poses for the left arm, checked for collisions against the CAD. The right arm mirrors them
const READY = [-34,-89.7,35,63.8,0,45], ABOVE = [-24.4,2.4,24.3,28.8,0,85], OVERBIN = [28.6,-85.7,30.1,62.7,0,45];
const GRAB = [{ q:[-18.3,53.2,-6.5,-1.3,0,85], shut:50, at:mul(T(275,214,33.3), mul(rot([0,0,1], 13*RAD), rot([1,0,0], -90*RAD))) }, { q:[-18.5,59.3,-14.5,-.3,0,70], shut:44, at:T(269,-217,27) }];
const BIN = { x:325, y:0, r:112, h:280 };
const HEX = { white:'EDEAE3', graphite:'4A4F55', orange:'F0601F', rubber:'2B2D30', black:'33363A', gloss:'24272B', alu:'B9BDC2', navy:'2F4A85', teal:'0E7F87', bone:'D9D6CC', grey:'8D9298', pcb:'1C7A48', pcbblue:'2A5BB0', yellow:'F2B90C', red:'C81414', green:'1C9A4B', blue:'1F5FD0', smoke:'4A5058', light:'FFB670', lens:'1D3D78', card:'CDB795', can:'D8432B', paper:'F1EEE6', bin:'7C858D' };
const rgb = h => [0,2,4].map(i => parseInt(h.slice(i, i+2), 16) / 255);
// where each part goes when the robot is taken apart
function offset(n, l, side) {
  if (l >= 0) return l ? [0, side*120, 500] : [0, side*120, 440];
  const w = /(\d)$/.exec(n), a = w && WHEEL[w[1]-1] * RAD, out = d => [cos(a)*d, sin(a)*d, 0];
  if (/^(Omni|Wheel (cap|rollers))/.test(n)) return out(125);
  if (/^Wheel hub/.test(n)) return out(78);
  if (/^Wheel guard/.test(n)) return out(28);
  if (/^(Wheel actuator|Motor bracket)/.test(n)) { const o = out(/act/.test(n) ? 0 : 34); o[2] = 118; return o; }
  if (n === 'Battery door') return [-50, 95, 0];
  if (n === 'Lower body shell' || n === 'Lower bumper') return n === 'Lower bumper' ? [30,0,0] : [0,0,0];
  if (n === 'Base deck' || n === 'Main fuse box') return [0,0,118];
  if (/^(24 V|Battery strap|Strap)/.test(n)) return [0,0,/24/.test(n) ? 128 : 156];
  if (/^(Post|LiDAR deck)/.test(n)) return [0,0,215];
  if (/^LiDAR/.test(n)) return [0,0,232];
  if (n === 'Power deck' || /^(Raspberry|Pi |CAN|Left arm s|Right arm s|12 V|Motion)/.test(n)) return [0,0,/CAN/.test(n) ? 372 : 345];
  if (/^(DIN|USB)/.test(n)) return [/USB/.test(n) ? 26 : 0, 0, 362];
  if (/^(PLC|Motor relay|Terminal)/.test(n)) return [-46,0,362];
  if (/^(Upper|Front|Status|Rear)/.test(n)) return [/^(Front|Status|Upper b(u))/.test(n) ? 16 : /Rear/.test(n) ? -30 : 0, 0, 470];
  if (n === 'Top deck') return [0,0,540];
  if (/^(E-stop|Start|Reset)/.test(n)) return [0,0,/contact/.test(n) ? 520 : 585];
  if (/^(Neck|Head)/.test(n)) return [0,0,600];
  return [0,0,0];
}
// ---------- what each system lights up. lit: true colour. links: how power or data travels (drawn as routes, not as real wiring)
const arms = 'Shoulder|Upper arm|Forearm|Elbow|Wrist|Roll|Hand|F(ixed|inger)|Moving';
const VIEWS = {
  robot:   { lit:/./, apart:0, az:35, el:17, scene:'fold' },
  apart:   { lit:/./, apart:1, az:35, el:20, scene:'fold' },
  drive:   { lit:/^(Omni|Wheel|Motor b)/, apart:0, az:38, el:27, scene:'drive', box:[-330,330,-330,330,0,560] },
  wheel:   { lit:/^(Omni wheel 1|Wheel (cap|rollers|hub|actuator|guard) 1|Motor bracket 1)$/, apart:.62, az:96, el:16, scene:'wheel', box:[-60,260,-30,360,0,300] },
  power:   { lit:/^(24 V|Battery s|Strap|Main fuse|Motor relay|PLC|Terminal|DIN|12 V|Pi 5 V|(Left|Right) arm supply|E-stop|Start|Reset|Wheel actuator)/, apart:1, az:148, el:20, scene:'power', links:'power' },
  map:     { lit:/^(LiDAR (base|head)|Upper bumper|Lower bumper)/, apart:0, az:128, el:33, scene:'map', trash:1, box:[-430,560,-500,500,0,330] },
  brain:   { lit:/^(Raspberry|Pi c|CAN|USB|Motion|(Left|Right) arm servo|PLC, |LiDAR (base|head)|Head (camera|visor)|Wrist camera|Wheel actuator)/, apart:1, az:28, el:22, scene:'fold', links:'data' },
  arms:    { lit:new RegExp('^(' + arms + ')'), apart:0, az:42, el:20, scene:'pick', trash:1, box:[-150,450,-300,300,0,560] },
  see:     { lit:/^(Head|Neck|Wrist camera)/, apart:0, az:58, el:22, scene:'pick', trash:1, cones:1, box:[-150,680,-380,380,0,690] },
  touch:   { lit:/finger/i, apart:0, az:62, el:12, scene:'pick', trash:1, box:[150,380,90,330,0,210] },
  train:   { lit:/^(Raspberry|Pi c|CAN|USB|Head camera|Head visor|Wrist camera)/, apart:0, az:35, el:17, scene:'pick', trash:1, box:[-260,450,-330,330,0,680] },
  all:     { lit:/./, apart:0, az:44, el:19, scene:'pick', trash:1, box:[-260,460,-340,340,0,680] },
};
const LINKS = {
  power: [ ['24 V battery','Main fuse box'], ['Main fuse box','Motor relay','sw'], ['Motor relay','Wheel actuator 1','sw'], ['Motor relay','Wheel actuator 2','sw'], ['Motor relay','Wheel actuator 3','sw'], ['Motor relay','Left arm supply','sw'], ['Motor relay','Right arm supply','sw'], ['Main fuse box','12 V supply'], ['12 V supply','PLC, Arduino Opta'], ['Main fuse box','Pi 5 V supply'], ['E-stop contacts','Motor relay','sw'], ['PLC, Arduino Opta','Motor relay','sw'] ],
  data: [ ['Head camera lens','USB hub'], ['LiDAR head','USB hub'], ['Left arm servo board','USB hub'], ['Right arm servo board','USB hub'], ['USB hub','Raspberry Pi 5'], ['Motion sensor','Raspberry Pi 5'], ['Raspberry Pi 5','CAN board'], ['CAN board','Wheel actuator 1'], ['CAN board','Wheel actuator 2'], ['CAN board','Wheel actuator 3'], ['PLC, Arduino Opta','Raspberry Pi 5'], ['Wrist camera lens|1','USB hub'], ['Wrist camera lens|-1','USB hub'] ],
};
// ---------- shaders
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 M,VP; uniform vec3 R,U,D; out vec3 vn; out vec3 wp; out vec3 lp;
void main(){ vec4 w=M*vec4(p,1.); wp=w.xyz; lp=p; vec3 k=mat3(M)*n; vn=vec3(dot(k,R),dot(k,U),dot(k,D)); gl_Position=VP*w; }`;
const FS = `#version 300 es
precision highp float; in vec3 vn; in vec3 wp; in vec3 lp; uniform vec3 col,paper,ink; uniform float lit,tone,id,alpha,hot,dark; uniform vec3 R,U,D;
layout(location=0) out vec4 o; layout(location=1) out vec4 g;
void main(){
  if(alpha<.995){ vec2 q=mod(gl_FragCoord.xy,4.); int i=int(q.x)+int(q.y)*4; int b[16]=int[](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); if(alpha<=(float(b[i])+.5)/16.) discard; }
  vec3 n=normalize(vn); if(n.z<0.) n=-n; vec3 w=normalize(n.x*R+n.y*U+n.z*D);
  float s=.5+.5*w.z; float side=.5+.5*n.x;            // tops lightest, the right-hand faces a step darker
  float sh=mix(.80,1.,smoothstep(.45,1.,s))-.10*side*(1.-smoothstep(.5,.98,s))-.06*(1.-smoothstep(.0,.5,s));
  float lum=dot(col,vec3(.3,.59,.11));
  vec3 plain=paper*(dark>.5?mix(.62,1.12,(sh-.64)/.36)*(1.+.5*lum):sh*(1.-.13*(1.-lum)));
  vec3 real=col*(sh*1.04)+ (lum<.35? .05*pow(max(0.,dot(n,normalize(vec3(-.4,.7,.6)))),8.):0.);
  o=vec4(mix(plain,real,lit),1.); o.rgb=mix(o.rgb,vec3(.94,.376,.122),hot*.55);
  g=vec4(id/255.,tone,n.xy*.5+.5); }`;
const FLOOR = `#version 300 es
precision highp float; in vec3 vn; in vec3 wp; in vec3 lp; uniform vec3 bg,ink; uniform vec4 blob; uniform vec2 fade; uniform float dark; layout(location=0) out vec4 o; layout(location=1) out vec4 g;
void main(){ vec2 q=wp.xy/100.; vec2 d=abs(fract(q-.5)-.5)/fwidth(q); float l=1.-min(min(d.x,d.y)/1.3,1.); float r=length(wp.xy-vec2(fade.y,0.));
  float a=l*.15*(1.-smoothstep(fade.x*.45,fade.x,r)); float s=length(wp.xy-blob.xy); float h=blob.w*exp(-pow(s/blob.z,4.));
  vec3 c=mix(bg,dark>.5?vec3(.02):vec3(.30,.29,.27),h); o=vec4(mix(c,ink,a),1.); g=vec4(0.); }`;
const RVS = `#version 300 es
layout(location=0) in vec4 p; uniform mat4 VP; out float s; void main(){ s=p.w; gl_Position=VP*vec4(p.xyz,1.); }`;
const RFS = `#version 300 es
precision highp float; in float s; uniform vec4 c; uniform float dash,shift; layout(location=0) out vec4 o; layout(location=1) out vec4 g;
void main(){ if(dash>0.&&fract((s-shift)/dash)>.42) discard; o=vec4(c.rgb,1.); g=vec4(0.); }`;
const QVS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const EFS = `#version 300 es
precision highp float; uniform sampler2D C,G; uniform highp sampler2D Z; uniform float zr; uniform vec3 ink,bg; uniform float wide; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy), m=textureSize(C,0)-1; vec4 g0=texelFetch(G,c,0); float z0=texelFetch(Z,c,0).r; float e=0.,t=0.;
  ivec2 k[4]=ivec2[](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1)); float zs[4]; vec4 gs[4];
  int w=int(wide);
  for(int i=0;i<4;i++){ ivec2 q=clamp(c+k[i]*w,ivec2(0),m); gs[i]=texelFetch(G,q,0); zs[i]=texelFetch(Z,q,0).r; }
  for(int i=0;i<4;i++){ vec4 g1=gs[i]; bool df=abs(g1.r-g0.r)>.001; vec4 near=zs[i]<z0?g1:g0;
    if(df){ if(near.r>0.){ e=max(e,1.); t=max(t,near.g);} }
    else if(g0.r>0.){ vec2 a=g0.ba*2.-1.,b=g1.ba*2.-1.; float dn=dot(vec3(a,sqrt(max(0.,1.-dot(a,a)))),vec3(b,sqrt(max(0.,1.-dot(b,b))))); if(dn<.86){ float f=.62*smoothstep(.86,.70,dn)+.0; if(f>e){e=f;} t=max(t,g0.g);} } }
  if(g0.r>0.){ float dd=max(abs(zs[0]+zs[1]-2.*z0),abs(zs[2]+zs[3]-2.*z0))*zr; if(dd>5.&&abs(gs[0].r-g0.r)<.001&&abs(gs[1].r-g0.r)<.001&&abs(gs[2].r-g0.r)<.001&&abs(gs[3].r-g0.r)<.001){ e=max(e,.8); t=max(t,g0.g);} }
  vec3 col=texelFetch(C,c,0).rgb; o=vec4(mix(col,ink,e*t),1.); }`;
const DFS = `#version 300 es
precision highp float; uniform sampler2D C; in vec2 v; out vec4 o; void main(){ vec2 h=.25*(fwidth(v)); o=(texture(C,v+h*vec2(1,1))+texture(C,v+h*vec2(-1,1))+texture(C,v+h*vec2(1,-1))+texture(C,v+h*vec2(-1,-1)))*.25; }`;

async function mount(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { antialias:false, alpha:false, powerPreference:'high-performance' });
  if (!gl) throw new Error('webgl2');
  const d = typeof opt.data === 'object' ? opt.data : await (await fetch(opt.data || 'robot.json')).json();
  const bin = (Uint8Array.fromBase64 ? Uint8Array.fromBase64(d.bin) : Uint8Array.from(atob(d.bin), c => c.charCodeAt(0))).buffer;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v],[gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const main = prog(VS, FS), flo = prog(VS, FLOOR), rib = prog(RVS, RFS), edge = prog(QVS, EFS), down = prog(QVS, DFS);
  const mesh = (pos, nor, idx) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); let b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, nor, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 0, 0); b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: idx.length }; };
  const boxMesh = (x0,x1,y0,y1,z0,z1) => { const P=[],N=[],F=[]; for (const [a,s] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]) { const lo=[x0,y0,z0],hi=[x1,y1,z1],b=(a+1)%3,c=(a+2)%3,k=P.length/3; for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) { const q=[0,0,0]; q[a]=s>0?hi[a]:lo[a]; q[b]=u?hi[b]:lo[b]; q[c]=v?hi[c]:lo[c]; P.push(...q); const n=[0,0,0]; n[a]=127*s; N.push(...n); } F.push(k,k+1,k+2,k,k+2,k+3); } return mesh(new Float32Array(P), new Int8Array(N), new Uint16Array(F)); };
  // parts, one instance each. Arm parts are used twice, once per side
  const items = []; let id = 0;
  for (const p of d.parts) {
    const pos = new Float32Array(p.v*3), raw = new Int16Array(bin, p.o, p.v*3); for (let i = 0; i < raw.length; i++) pos[i] = raw[i] / 40;
    const nor = new Int8Array(bin, p.o + p.v*6, p.v*3); let o = p.o + p.v*9; o += (p.v*9) % 2;
    const m = mesh(pos, nor, new Uint16Array(bin, o, p.f*3)), c = [(p.b[0]+p.b[3])/2, (p.b[1]+p.b[4])/2, (p.b[2]+p.b[5])/2];
    for (const side of p.l >= 0 ? [1,-1] : [0]) items.push({ name:p.n, link:p.l, side, mesh:m, box:p.b, c, mat:p.m, col:rgb(HEX[p.m]), id:++id, lit:1, tone:.8, hot:0, alpha:1, off:offset(p.n, p.l, side), wheel:/^(Omni wheel|Wheel (cap|rollers|hub)) (\d)/.exec(p.n)?.[3] - 1 });
  }
  const prop = (n, b, mat, x = {}) => { const it = { name:n, prop:1, link:-1, side:0, mesh:boxMesh(...b), box:[b[0],b[2],b[4],b[1],b[3],b[5]], c:[(b[0]+b[1])/2,(b[2]+b[3])/2,(b[4]+b[5])/2], mat, col:rgb(HEX[mat]), id:++id, lit:0, tone:.4, hot:0, alpha:0, off:[0,0,0], ...x }; items.push(it); return it; };
  const lathe = (pr, n = 48, wob = 0) => { const P=[],N=[],F=[]; for (let i = 0; i+1 < pr.length; i++) { const [r0,z0] = pr[i], [r1,z1] = pr[i+1], l = hypot(r1-r0, z1-z0) || 1, nr = (z1-z0)/l, nz = (r0-r1)/l, k = P.length/3; for (let j = 0; j <= n; j++) { const a = j/n*2*PI, c = cos(a), v = sin(a); P.push(r0*c, r0*v, z0, r1*c, r1*v, z1); for (let q = 0; q < 2; q++) N.push(Math.round(127*nr*c), Math.round(127*nr*v), Math.round(127*nz)); if (j < n) { const o = k + j*2; F.push(o, o+2, o+1, o+1, o+2, o+3); } } } return mesh(new Float32Array(P), new Int8Array(N), new Uint16Array(F)); };
  const crumple = r => { const P=[],N=[],F=[], g = (1+sqrt(5))/2; let V = [[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]], T3 = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(f => f.map(i => V[i]));
    T3 = T3.flatMap(([a,b,c]) => { const m = (p, q) => p.map((x, i) => (x+q[i])/2), d = m(a,b), e = m(b,c), f = m(c,a); return [[a,d,f],[d,b,e],[f,e,c],[d,e,f]]; });
    const out = p => { const l = hypot(...p), u = p.map(x => x/l), k = r*(.86 + .14*sin(u[0]*7.3 + u[1]*11.1 + u[2]*5.7)); return u.map(x => x*k); };
    for (const t of T3) { const [a,b,c] = t.map(out), u = b.map((x, i) => x-a[i]), v = c.map((x, i) => x-a[i]), n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], l = hypot(...n) || 1, k = P.length/3; P.push(...a,...b,...c); for (let i = 0; i < 3; i++) N.push(...n.map(x => Math.round(127*x/l))); F.push(k,k+1,k+2); } return mesh(new Float32Array(P), new Int8Array(N), new Uint16Array(F)); };
  const BOXES = [[-60,90,330,480],[-430,-310,-60,90],[-140,10,-470,-330]];
  for (const b of BOXES) prop('Box on the floor', [...b,0,190], 'card', { map:1 });
  { const { x, y, r, h } = BIN, b = prop('Trash bin, 28 cm tall', [x-r,x+r,y-r,y+r,0,h], 'bin', { trash:1, lit:1 }); b.mesh = lathe([[0,3],[r*.82,3],[r*.82,0],[r-3,h-4],[r,h-4],[r,h],[r-4,h],[r*.82-4,6]]); b.at = T(x, y, 0); }
  prop('Empty can', [-33,33,-33,33,-61,61], 'can', { trash:1, pick:1, mesh:lathe([[0,-58],[23,-61],[33,-52],[33,50],[27,61],[25,58],[0,58]]) });
  prop('Crumpled paper', [-27,27,-27,27,-27,27], 'paper', { trash:1, pick:2, mesh:crumple(29) });
  const byName = {}; for (const it of items) { byName[it.name + '|' + it.side] = it; if (!it.side || it.side === 1) byName[it.name] = it; }
  const quad = gl.createVertexArray(); { gl.bindVertexArray(quad); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); for (const q of [edge, down]) { const l = gl.getAttribLocation(q.p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); } }
  const floorMesh = mesh(new Float32Array([-1600,-1600,0,1600,-1600,0,1600,1600,0,-1600,1600,0]), new Int8Array([0,0,127,0,0,127,0,0,127,0,0,127]), new Uint16Array([0,1,2,0,2,3]));
  const ribA = gl.createVertexArray(), ribB = gl.createBuffer(); gl.bindVertexArray(ribA); gl.bindBuffer(gl.ARRAY_BUFFER, ribB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  // ---------- targets
  let budget, W = 0, H = 0, gw = 0, gh = 0, ss = 2, fb, fb2, tC, tG, tZ, tE;
  const tex = (f, i, t, l) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, gw, gh, 0, f, t, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, l ? gl.LINEAR : gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return x; };
  function size() {
    const dpr = min(2, devicePixelRatio || 1), w = max(2, Math.round(canvas.clientWidth * dpr)), h = max(2, Math.round(canvas.clientHeight * dpr)); if (w === W && h === H && budget === opt.maxSamples) return;
    budget = opt.maxSamples;
    W = canvas.width = w; H = canvas.height = h; ss = min(2, sqrt((opt.maxSamples || 6.5e6) / (w*h))); gw = Math.round(w*ss); gh = Math.round(h*ss);
    for (const t of [tC,tG,tZ,tE]) t && gl.deleteTexture(t); for (const f of [fb,fb2]) f && gl.deleteFramebuffer(f);
    tC = tex(gl.RGBA, gl.RGBA8, gl.UNSIGNED_BYTE); tG = tex(gl.RGBA, gl.RGBA8, gl.UNSIGNED_BYTE); tZ = tex(gl.DEPTH_COMPONENT, gl.DEPTH_COMPONENT24, gl.UNSIGNED_INT); tE = tex(gl.RGBA, gl.RGBA8, gl.UNSIGNED_BYTE, 1);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tC, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tG, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tZ, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    fb2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tE, 0); dirty = true;
  }
  // ---------- state
  const still = matchMedia('(prefers-reduced-motion: reduce)'); let theme = { bg:[.984,.984,.98], paper:[1,1,1], ink:[.13,.13,.15], dark:0 };
  let name = 'robot', V = VIEWS.robot, clock = 0, sceneT = 0, last = 0, dirty = true, seen = true, playing = !still.matches, picked = null, hover = null, stopped = false, stopT = 0, raf = 0;
  const S = { apart:0, wantApart:0, az:35, el:17, wAz:35, wEl:17, frame:null, wheel:[0,0,0], rpm:[0,0,0], body:[0,0,0], bodyW:0, q:[[...FOLD],[...FOLD]], trash:0, map:0, show:[1,1], routes:0, cones:0, run:1, press:0, scan:0, hits:[], zoom:1 };
  const lerpQ = (a, b, t) => a.map((x, i) => mix(x, b[i], ease(t))), withPan = (q, p, g) => { q = [...q]; q[0] = p; if (g != null) q[5] = g; return q; };
  // one arm picks up its piece of trash, lifts it, turns and drops it in the bin, then the other arm does the same
  const HALF = 5.9, SHUT = 2, LET = 4.7; const side = (q, s) => { q = [...q]; q[0] *= s; return q; };
  function pickPose(u, s) { const G = GRAB[s > 0 ? 0 : 1], g = (q, x) => { q = [...q]; q[5] = x; return q; };
    const K = [[0,READY],[.9,ABOVE],[1.6,G.q],[SHUT+.1,g(G.q,G.shut)],[2.9,g(ABOVE,G.shut)],[3.7,g(READY,G.shut)],[4.5,g(OVERBIN,G.shut)],[4.95,g(OVERBIN,66)],[5.6,READY]];
    let i = 0; while (i < K.length-2 && u > K[i+1][0]) i++; return side(lerpQ(K[i][1], K[i+1][1], (u-K[i][0])/(K[i+1][0]-K[i][0])), s); }
  function pick(t, s) { const u = ((t + (s > 0 ? 0 : HALF)) % (2*HALF) + 2*HALF) % (2*HALF), G = GRAB[s > 0 ? 0 : 1], A = G.at, hand = u => mul(ARM[s > 0 ? 0 : 1], fk(pickPose(u, s))[5]);
    let B = A, show = 1; if (u > SHUT) { B = mul(mul(hand(min(u, LET)), inv(hand(SHUT))), A); if (u > LET) { const d = u - LET, c0 = [0,0,0], c = pt(B, c0), f = clamp(d/.2), low = s > 0 ? 72 : 38; B = [...B]; B[12] += (BIN.x - c[0])*f; B[13] += (BIN.y - c[1])*f; B[14] += max(low, c[2] - 4905*d*d) - c[2]; } show = u < 7.6 ? 1 : u < 8.1 ? 1 - (u-7.6)/.5 : u < 8.5 ? 0 : clamp((u-8.5)/.5); if (u > 8.1) B = A; }
    return { q:pickPose(u, s), B, show }; }
  const drivePath = t => { const w = .9, r = 105; return [r*cos(w*t) - r*.0, r*sin(w*t), .55*sin(.45*t)]; };
  const turntable = () => name === 'robot' || name === 'apart';
  function update(dt) {
    const k = still.matches ? 1 : 1 - exp(-dt*4.2), kk = still.matches ? 1 : 1 - exp(-dt*3), mv = playing;
    if (mv) {
      clock += dt; sceneT += dt;
      if (turntable() && !drag) S.wAz += dt * 9;
    }
    const t = sceneT, sc = V.scene;
    S.apart += (S.wantApart - S.apart)*kk; S.az += (S.wAz - S.az)*k; S.el += (S.wEl - S.el)*k;
    S.trash += ((V.trash ? 1 : 0) - S.trash)*k; S.map += ((sc === 'map' ? 1 : 0) - S.map)*k; S.routes += ((V.links && S.apart > .7 ? 1 : 0) - S.routes)*k; S.cones += ((V.cones ? 1 : 0) - S.cones)*k;
    // drive
    let body = [0,0,0], vel = [0,0,0]; const run = sc === 'power' ? (stopped ? 0 : 1) : 1; S.run += (run - S.run)*(still.matches ? 1 : 1 - exp(-dt*7)); S.press += ((stopped ? 1 : 0) - S.press)*(still.matches ? 1 : 1 - exp(-dt*18));
    if (sc === 'drive') { body = drivePath(t); const a = drivePath(t-.01), b = drivePath(t+.01); vel = body.map((_, i) => (b[i]-a[i])/.02); }
    S.bodyW += ((sc === 'drive' ? 1 : 0) - S.bodyW)*k; if (sc === 'drive') S.path = body; const P = S.path || [0,0,0]; S.body = P.map(x => x*S.bodyW);
    const yaw = S.body[2], vb = [cos(yaw)*vel[0]+sin(yaw)*vel[1], -sin(yaw)*vel[0]+cos(yaw)*vel[1]];
    WHEEL.forEach((a, i) => { a *= RAD; let w = -((-sin(a)*vb[0] + cos(a)*vb[1]) + WR*vel[2]) / WZ; if (sc === 'wheel') w = i ? 0 : 3.2; if (sc === 'power') w = 3.2*S.run; if (mv) S.wheel[i] += w*dt; S.rpm[i] = w*60/(2*PI); });
    // arms
    for (const s of [0,1]) { const r = sc === 'pick' && pick(max(0, t - .9), s ? -1 : 1); let g = sc === 'pick' ? r.q : FOLD; if (sc === 'power' && stopped) g = SLUMP;
      S.q[s] = S.q[s].map((x, i) => sc === 'pick' && sceneT > 1.6 ? g[i] : x + (g[i]-x)*(still.matches ? 1 : 1 - exp(-dt*(stopped ? 5 : 4)))); S['b'+s] = sc === 'pick' ? r.B : GRAB[s].at; S.show[s] = sc === 'pick' ? r.show : 1; }
    S.scan = mv ? (S.scan + dt*2.6) % (2*PI) : S.scan;
    // which parts are lit
    for (const it of items) { const l = it.prop ? (it.trash ? 1 : 0) : V.lit.test(it.name) ? 1 : 0; const sel = picked && it.name === picked.name && (it.side === picked.side || !picked.side), h = hover && it.name === hover.name && it.side === hover.side;
      it.lit += (l - it.lit)*k; it.tone += ((it.prop ? (it.trash ? .8 : .4) : l ? .95 : .34) - it.tone)*k; it.hot += ((sel ? 1 : h ? .5 : 0) - it.hot)*(still.matches ? 1 : 1 - exp(-dt*14)); const vis = it.map ? S.map : it.pick ? S.trash*S.show[it.pick-1] : it.trash ? S.trash : 1; it.alpha = vis; }
  }
  // a part's place in the world
  function place() {
    const e = ease(S.apart), base = mul(T(S.body[0], S.body[1], 0), rot([0,0,1], S.body[2])), F = [fk(S.q[0]), fk(S.q[1])];
    for (const it of items) { let m = it.prop ? I() : base; const o = it.off; if (e > 0 && !it.prop) m = mul(m, T(o[0]*e, o[1]*e, o[2]*e));
      if (it.link >= 0) { const s = it.side > 0 ? 0 : 1; m = mul(m, mul(ARM[s], F[s][it.link])); }
      else if (it.wheel >= 0) { const a = WHEEL[it.wheel]*RAD; m = mul(m, about([0,0,WZ], [cos(a), sin(a), 0], S.wheel[it.wheel])); }
      else if (it.name === 'E-stop button') m = mul(m, T(0,0,-5*S.press)); else if (it.name === 'LiDAR head') m = m;
      if (it.pick) m = S['b'+(it.pick-1)] || I(); else if (it.at) m = it.at; it.m = m; }
  }
  let R, U, D; function axes() { const a = S.az*RAD, e = S.el*RAD; R = [-sin(a), cos(a), 0]; U = [-cos(a)*sin(e), -sin(a)*sin(e), cos(e)]; D = [cos(a)*cos(e), sin(a)*cos(e), sin(e)]; }
  const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function frame(dt) { // fit what matters, smoothly
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; const add = p => { const x = dot(p,R), y = dot(p,U); x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y); };
    const corners = (b, m) => { for (let i = 0; i < 8; i++) { const p = [b[i&1?3:0], b[i&2?4:1], b[i&4?5:2]]; add(m ? pt(m, p) : p); } };
    const w = abs(S.wantApart - V.apart) < .12; if (V.box && w) { const b = V.box; corners([b[0],b[2],b[4],b[1],b[3],b[5]]); } else for (const it of items) if (!it.prop) { const o = it.off, e = S.wantApart, c = it.link >= 0 ? pt(it.m, it.c) : null; if (c) { add(c); continue; } const b = it.box; corners([b[0]+o[0]*e,b[1]+o[1]*e,b[2]+o[2]*e,b[3]+o[0]*e,b[4]+o[1]*e,b[5]+o[2]*e]); }
    const pad = V.box && w ? 1.04 : 1.16, [width, height, lift] = opt.room || [1, 1, 0],
      s = max((x1-x0)*pad/(W*width), (y1-y0)*pad/(H*height)), g = [(x0+x1)/2, (y0+y1)/2 - lift*H*s, Math.log(s)]; if (!S.frame || still.matches) S.frame = g; else { const k = 1 - exp(-dt*3.4); S.frame = S.frame.map((x, i) => x + (g[i]-x)*k); } }
  // ribbons: routes, laser rays, camera views
  const routes = () => { const out = []; const push = (pts, width, col, dash = 0, speed = 0) => out.push({ pts, width, col, dash, speed }); const OR = theme.acc || [.94,.376,.122], IK = theme.dark ? [.75,.75,.75] : [.42,.42,.45];
    let ri = 0; if (S.routes > .02 && V.links) for (const [a, b, sw] of LINKS[V.links]) { const A = byName[a], B = byName[b]; if (!A || !B) continue; const p = pt(A.m, A.c), q = pt(B.m, B.c), on = !sw || !stopped; const zc = mix(p[2], q[2], .3 + .4*((ri++*.37)%1)); const pts = abs(p[2]-q[2]) > 60 ? [p, [p[0],p[1],zc], [q[0],q[1],zc], q] : [p, q]; const n = S.routes, base = V.links === 'power' ? (on ? [.97,.72,.58] : [.72,.72,.72]) : theme.data || [.62,.72,.92]; push(cut(pts, n), 2.6, theme.dark ? base.map(x => x*.5) : base); push(cut(pts, n).map(p => p.map((x, i) => x + D[i]*1.5)), on ? 4.2 : .01, V.links === 'power' ? (on ? OR : [.6,.6,.6]) : theme.dark ? [.55,.72,1] : [.17,.36,.78], on ? 26 : 9, on ? 90 : 0); }
    if (S.map > .05) { const N = 120, z = 158; for (let i = 0; i < N; i++) { const a = i/N*2*PI, age = ((S.scan - a) / (2*PI) + 2) % 1, r = cast(a); if (age < .3) { const f = 1 - age/.3, l = r < 900 ? r : 620; push([[27*cos(a),27*sin(a),z],[l*cos(a),l*sin(a),z]], 1.4 + 1.8*f, mixc(theme.dark ? [.30,.20,.15] : [.98,.80,.70], OR, f*f)); } if (r < 900) { const c = [r*cos(a), r*sin(a), z]; push([c.map((x, i) => x + D[i]*6 - U[i]*6), c.map((x, i) => x + D[i]*6 + U[i]*6)], 12, mixc(OR, theme.bg, age*.35)); } } }
    if (S.cones > .05) { const f = S.cones; const cone = (m, o, dir, up, hx, hy, len) => { const right = [dir[1]*up[2]-dir[2]*up[1], dir[2]*up[0]-dir[0]*up[2], dir[0]*up[1]-dir[1]*up[0]], O = pt(m, o), C = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b]) => { const e = pt(m, [0,1,2].map(i => o[i] + (dir[i] + a*hx*right[i] + b*hy*up[i])*len)); let k = 1; if (e[2] < 2 && O[2] > 2) k = (O[2]-2)/(O[2]-e[2]); return O.map((x, i) => mix(x, e[i], k*f)); }); for (const c of C) push([O, c], 1.8, IK); push([...C, C[0]], 2.4, OR); };
      const h = 45*RAD; cone(byName['Head shell'].m, byName['Head camera lens'].c, [cos(h),0,-sin(h)], [sin(h),0,cos(h)], .5, .4, 640);
      for (const s of [1,-1]) { const it = byName['Wrist camera lens|' + s]; cone(it.m, it.c, [.93,0,.37], [-.37,0,.93], .5, .38, 150); } }
    return out; };
  const mixc = (a, b, t) => a.map((x, i) => mix(x, b[i], t)), cut = (p, n) => { if (n > .985) return p; let L = 0; for (let i = 1; i < p.length; i++) L += dist(p[i-1], p[i]); let r = L*n; const o = [p[0]]; for (let i = 1; i < p.length; i++) { const l = dist(p[i-1], p[i]); if (r >= l) { o.push(p[i]); r -= l; } else { o.push(p[i].map((x, k) => mix(p[i-1][k], x, r/(l||1)))); break; } } return o; }, dist = (a, b) => hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
  const cast = a => { let best = 1e3; const c = cos(a), s = sin(a), v = s; { const q = c*BIN.x + v*BIN.y, w = q*q - BIN.x*BIN.x - BIN.y*BIN.y + 97*97; if (q > 0 && w > 0) best = q - sqrt(w); } for (const [x0,x1,y0,y1] of BOXES) { const tx = [x0/c, x1/c].sort((p,q)=>p-q), ty = [y0/s, y1/s].sort((p,q)=>p-q), n = max(tx[0], ty[0]), f = min(tx[1], ty[1]); if (n < f && n > 0) best = min(best, n); } return best < 1e3 ? best : 940; };
  function drawRibbons(list) { gl.useProgram(rib.p); gl.uniformMatrix4fv(rib.u.VP, false, VP); gl.bindVertexArray(ribA); gl.bindBuffer(gl.ARRAY_BUFFER, ribB);
    for (const r of list) { const v = []; let s = 0; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i-1], b = r.pts[i], dx = dot(b,R)-dot(a,R), dy = dot(b,U)-dot(a,U), l = hypot(dx,dy) || 1, L = dist(a,b), n = [0,1,2].map(k => (-dy/l*R[k] + dx/l*U[k])*r.width/2), e = [0,1,2].map(k => (dx/l*R[k] + dy/l*U[k])*r.width/2*(r.pts.length > 2 ? 1 : 0)), A = a.map((x,k)=>x-e[k]), B = b.map((x,k)=>x+e[k]); const q = (p, sg, w) => [p[0]+n[0]*sg, p[1]+n[1]*sg, p[2]+n[2]*sg, w]; v.push(...q(A,1,s),...q(A,-1,s),...q(B,1,s+L),...q(B,1,s+L),...q(A,-1,s),...q(B,-1,s+L)); s += L; }
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STREAM_DRAW); gl.uniform4f(rib.u.c, ...r.col, 1); gl.uniform1f(rib.u.dash, r.dash); gl.uniform1f(rib.u.shift, r.speed*clock % 1e4); gl.drawArrays(gl.TRIANGLES, 0, v.length/4); } }
  let VP; const ZR = 5000;
  function render() {
    const [cx, cy, ls] = S.frame, s = exp(ls)/S.zoom, sx = 2/(W*s), sy = 2/(H*s); VP = [R[0]*sx,U[0]*sy,-D[0]*2/ZR,0, R[1]*sx,U[1]*sy,-D[1]*2/ZR,0, R[2]*sx,U[2]*sy,-D[2]*2/ZR,0, -cx*sx,-cy*sy,0,1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0,0,gw,gh); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearBufferfv(gl.COLOR, 0, [...theme.bg,1]); gl.clearBufferfv(gl.COLOR, 1, [0,0,0,0]); gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.useProgram(main.p); const u = main.u; gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.R,R); gl.uniform3fv(u.U,U); gl.uniform3fv(u.D,D); gl.uniform3fv(u.paper, theme.paper); gl.uniform1f(u.dark, theme.dark);
    for (const it of items) { if (it.alpha < .02) continue; gl.uniformMatrix4fv(u.M, false, it.m); let c = it.col; if (it.name === 'Status light') c = stopped && V.scene === 'power' ? [.78,.08,.08] : V.scene === 'power' ? [.2,.75,.4] : c; gl.uniform3fv(u.col, c); gl.uniform1f(u.lit, it.lit); gl.uniform1f(u.tone, it.tone); gl.uniform1f(u.hot, it.hot); gl.uniform1f(u.id, it.id); gl.uniform1f(u.alpha, it.alpha); gl.bindVertexArray(it.mesh.a); gl.drawElements(gl.TRIANGLES, it.mesh.n, gl.UNSIGNED_SHORT, 0); }
    drawRibbons(routes());
    gl.useProgram(flo.p); gl.depthMask(false); gl.uniformMatrix4fv(flo.u.M, false, T(0,0,-.4)); gl.uniformMatrix4fv(flo.u.VP, false, VP); gl.uniform3fv(flo.u.bg, theme.bg); gl.uniform3fv(flo.u.ink, theme.ink); gl.uniform1f(flo.u.dark, theme.dark); gl.uniform2f(flo.u.fade, V.scene === 'map' ? 1100 : 760, 0); gl.uniform4f(flo.u.blob, S.body[0], S.body[1], 178, theme.dark ? .55 : .28); gl.bindVertexArray(floorMesh.a); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad); const bind = (i, t, l) => { gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, i); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb2); gl.useProgram(edge.p); bind(0,tC,edge.u.C); bind(1,tG,edge.u.G); bind(2,tZ,edge.u.Z); gl.uniform1f(edge.u.zr, ZR); gl.uniform3fv(edge.u.ink, theme.ink); gl.uniform1f(edge.u.wide, 1); gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0,0,W,H); gl.useProgram(down.p); bind(0,tE,down.u.C); gl.drawArrays(gl.TRIANGLES,0,3);
  }
  const at = (x, y) => { const b = canvas.getBoundingClientRect(), px = new Uint8Array(4), X = floor((x-b.left)/b.width*gw), Y = floor((1-(y-b.top)/b.height)*gh); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(X, Y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.readBuffer(gl.COLOR_ATTACHMENT0); return px[0] ? items[px[0]-1] : null; };
  function readout() { if (!opt.onReadout) return; const sc = V.scene, f = x => (x < -.5 ? '\u2212' : '') + abs(Math.round(x)); let s = '';
    if (hover) s = hover.name + (hover.side ? hover.side > 0 ? ', left' : ', right' : ''); else if (sc === 'drive') s = 'wheels ' + S.rpm.map(f).join(' / ') + ' rpm'; else if (sc === 'wheel') s = f(abs(S.rpm[0])) + ' rpm, held by the actuator'; else if (sc === 'power') s = stopped ? 'relay open: wheels and arms off' : 'relay closed: motors have power'; else if (sc === 'map') s = 'beam 158 mm above the floor'; else if (name === 'robot') s = '388 × 345 × 671 mm, about 11.1 kg'; else if (name === 'apart') s = items.filter(i => !i.prop).length + ' parts drawn from the CAD'; else if (name === 'brain') s = '3 cameras in, 15 numbers out'; else if (V.scene === 'pick') s = 'left shoulder ' + f(S.q[0][1]) + '°, elbow ' + f(S.q[0][2]) + '°, gripper ' + f(S.q[0][5]) + '°'; opt.onReadout(s); }
  let fast = 0, settleUntil = 0, hoverAt = null;
  function loop(now) {
    raf = 0;
    if (!seen || document.hidden || gl.isContextLost()) return;
    const dt = clamp((now - last)/1000, 0, .05);
    last = now;
    if (hoverAt) {
      hover = at(...hoverAt); hoverAt = null;
      canvas.style.cursor = hover ? 'pointer' : 'grab';
    }
    size(); update(dt); place(); axes(); frame(dt); render();
    if (dirty || now - fast > 90) { fast = now; readout(); }
    dirty = false;
    if (playing || now < settleUntil) raf = requestAnimationFrame(loop);
  }
  // A paused scene only needs frames while responding to a manual change.
  const wake = () => {
    dirty = true;
    if (!playing && !still.matches) settleUntil = performance.now() + 1600;
    if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); }
  };
  // ---------- hands
  let drag = null, moved = 0; const pts = new Map();
  canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); drag = { x:e.clientX, y:e.clientY, az:S.wAz, el:S.wEl, t:e.pointerType }; moved = 0; });
  canvas.addEventListener('pointermove', e => { if (drag && pts.has(e.pointerId)) { const dx = e.clientX-drag.x, dy = e.clientY-drag.y; moved = max(moved, hypot(dx,dy)); if (moved > 4) { if (turntable() && playing) api.play(false); if (!canvas.hasPointerCapture?.(e.pointerId)) try { canvas.setPointerCapture(e.pointerId); } catch {} S.wAz = drag.az - dx*.45; if (drag.t !== 'touch') S.wEl = clamp(drag.el + dy*.3, 4, 78); } wake(); } else if (e.pointerType === 'mouse') { hoverAt = [e.clientX, e.clientY]; wake(); } });
  const up = e => { if (drag && moved <= 4 && e.type === 'pointerup') { const h = at(e.clientX, e.clientY); api.select(h && !h.prop ? h : null, true); } pts.delete(e.pointerId); drag = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { hoverAt = null; if (hover) { hover = null; wake(); } });
  canvas.addEventListener('keydown', e => { const m = { ArrowLeft:[-12,0], ArrowRight:[12,0], ArrowUp:[0,6], ArrowDown:[0,-6] }[e.key]; if (m) { e.preventDefault(); if (turntable() && playing) api.play(false); S.wAz += m[0]; S.wEl = clamp(S.wEl+m[1], 4, 78); wake(); } });
  new ResizeObserver(() => wake()).observe(canvas); new IntersectionObserver(r => { seen = r[0].isIntersecting; if (seen) wake(); }).observe(canvas); document.addEventListener('visibilitychange', () => !document.hidden && wake()); still.addEventListener('change', () => api.play(!still.matches));
  const api = {
    view(n) { if (!VIEWS[n]) return; if (n !== name) sceneT = still.matches && !playing ? 2.8 : 0; name = n; V = VIEWS[n]; const turn = Math.round((S.wAz - V.az)/360)*360; S.wAz = V.az + turn; S.wEl = V.el; S.wantApart = V.apart; stopped = false; picked = null; opt.onApart?.(S.wantApart); wake(); },
    apart(x) { S.wantApart = clamp(x); wake(); }, get apartNow() { return S.wantApart; },
    stop(x) { stopped = x == null ? !stopped : x; wake(); return stopped; },
    select(p, tell) { picked = typeof p === 'string' ? byName[p] : p; if (tell) opt.onPart?.(picked && { name:picked.name, side:picked.side }); wake(); },
    play(x) {
      playing = x == null ? !playing : x;
      if (playing) wake();
      else {
        cancelAnimationFrame(raf); raf = 0; settleUntil = 0;
        S.wAz = S.az; S.wEl = S.el;
      }
      opt.onPlay?.(playing);
      return playing;
    }, theme(t) { theme = { ...theme, ...t }; wake(); },
    parts: items.filter(i => !i.prop && i.side >= 0).map(i => i.name), jump(n = 240, dt = 1/60) { for (let i = 0; i < n; i++) { size(); update(dt); place(); axes(); frame(dt); } render(); readout(); }, wake };
  size(); if (opt.view) api.view(opt.view);
  update(0); place(); axes(); frame(0); wake(); return api;
}
window.RobotAnatomy = { mount, VIEWS };
})();
