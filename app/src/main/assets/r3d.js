/* 3D renderer: WebGL2, instanced meshes, GGX (PBR) lighting, shadow mapping */
const R3D=(()=>{
const c=document.createElement('canvas');c.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none';
const g=c.getContext('webgl2',{antialias:false});if(!g)return null;
document.body.insertBefore(c,document.getElementById('c'));
const VS=`#version 300 es
layout(location=0)in vec3 P;layout(location=1)in vec3 N;layout(location=2)in vec3 O;layout(location=3)in vec3 S;layout(location=4)in float A;layout(location=5)in vec3 K;layout(location=6)in vec2 M;
uniform vec3 uC,uEye,sR,sU,sF;uniform vec4 uCam;uniform float uS,uDepth,uT;uniform vec3 uH[8];
out vec3 lp,w,n,k;out vec2 m;out vec3 sc;
void main(){vec3 sz=S,off=O,col=K;float ang=A;if(M.x<-9.){float age=mod(uT-A+600.,600.),life=-M.x-10.,f=clamp(1.-age/life,0.,1.);off=O+S*age-vec3(0.,75.*age*age,0.);off.y=max(off.y,1.);sz=vec3(M.y*step(age,life)*min(1.,f*1.8));col=K*f;ang=0.;}float s=sin(ang),o=cos(ang);vec3 p=P*sz;if(M.x>=2.&&M.x<4.){vec2 q=vec2(P.x*4.5,atan(P.z,P.y)*3.8197);q.y+=.5*mod(floor(q.x),2.);p+=N*S*.09*smoothstep(.62,.2,length((fract(q)-.5)*vec2(1.,1.15)));}p.xz=mat2(o,s,-s,o)*p.xz;p+=off;lp=P;if(M.x>=4.){float b=P.y*P.y;p.x+=(sin(uT*1.8+O.x*.021+O.z*.013)+.4*sin(uT*4.3+O.z*.05))*b*S.y*.16;for(int i=0;i<8;i++){vec2 d=O.xz-uH[i].xy;float l=length(d);if(uH[i].z>0.&&l<uH[i].z*4.)p.xz+=d/max(l,1.)*(1.-l/(uH[i].z*4.))*b*S.y*.9;}}vec3 q=N/max(sz,vec3(.001));q.xz=mat2(o,s,-s,o)*q.xz;w=p;n=q;k=col;m=M;
vec3 d=p-uC;vec3 l=vec3(dot(d,sR)/uS,dot(d,sU)/uS,dot(d,sF)/(uS*2.));sc=l*.5+.5;
if(uDepth>.5){gl_Position=vec4(l,1);return;}
vec3 r=p-uEye;float x=r.x,y=r.y*uCam.z-r.z*uCam.w,z=-r.y*uCam.w-r.z*uCam.z;
gl_Position=vec4(x*uCam.x,y*uCam.y,z*(20010./19990.)-400000./19990.,z);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 lp,w,n,k;uniform float uT;uniform vec4 uP[12];uniform vec3 uPc[12];uniform sampler2D uPrev;uniform vec2 uRes;in vec2 m;in vec3 sc;uniform sampler2DShadow uMap;uniform vec3 uEye,uL,uC;uniform float uS,uRC,uDepth,uTx;out vec4 o;
void main(){if(uDepth>.5){o=vec4(1);return;}
if(m.x<0.){o=vec4(pow(k,vec3(2.2))*2.5,1);return;}
bool gnd=m.y<0.;
vec3 al=pow(k,vec3(2.2)),N=normalize(n),V=normalize(uEye-w);float rough=m.x,em=m.y;bool skin=rough>=2.&&rough<4.;if(rough>=4.)rough-=4.;float water=0.,ridge=0.;
if(skin){rough-=2.;vec2 s=vec2(lp.x*4.5,atan(lp.z,lp.y)*3.8197);s.y+=.5*mod(floor(s.x),2.);vec2 f=fract(s)-.5;float d=length(f*vec2(1.,1.15));ridge=smoothstep(.62,.3,d);N=normalize(N+(dFdx(vec3(ridge))*normalize(dFdx(w))+dFdy(vec3(ridge))*normalize(dFdy(w)))*-.7);al*=.62+.5*ridge+.08*sin(floor(s.x)*7.+floor(s.y)*3.);rough=clamp(rough+(1.-ridge)*.25,.08,1.);al*=mix(.55,1.,smoothstep(-.8,.4,n.y/max(length(n),.001)));}
if(em<0.){if(length(w.xz)>uRC)discard;vec2 q=abs(fract(w.xz/120.)-.5);al*=1.+.7*step(.49,max(q.x,q.y));al*=.85+.3*fract(sin(dot(floor(w.xz/9.),vec2(12.9,78.2)))*43758.5);em=0.;float X=w.x,Y=w.z;water=smoothstep(1.75,2.05,sin(X*.006)+sin(Y*.0071)+sin((X+Y)*.0037));if(water>0.){float c1=abs(sin(X*.07+uT*1.6+sin(Y*.05+uT))),c2=abs(sin(Y*.08-uT*1.3+sin(X*.04-uT)));al=mix(al,vec3(.004,.05,.08)+vec3(.1,.35,.4)*pow(1.-max(c1,c2),3.),water);rough=mix(rough,.12,water);N=normalize(mix(N,vec3(.12*sin(X*.05+uT*2.),1.,.12*cos(Y*.06+uT*1.7)),water));}}
if(dot(N,V)<0.)N=-N;
float sh=0.;if(abs(sc.x-.5)<.5&&abs(sc.y-.5)<.5){for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=texture(uMap,vec3(sc.xy+vec2(i,j)*uTx,sc.z-.0025));sh/=9.;}else sh=1.;
vec3 H=normalize(uL+V);float nl=max(dot(N,uL),0.),nv=max(dot(N,V),.001),nh=max(dot(N,H),0.),a2=pow(rough,4.),kk=(rough+1.)*(rough+1.)/8.;
float D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)),G=nl/(nl*(1.-kk)+kk)*nv/(nv*(1.-kk)+kk),F=.04+.96*pow(1.-max(dot(H,V),0.),5.);
vec3 c=al*mix(.18,.45,N.y*.5+.5)+(al*(1.-F)+D*G*F/(4.*nl*nv+.001)*3.14159)*nl*sh*2.2+al*em;
c+=water*pow(1.-max(dot(N,V),0.),3.)*vec3(.25,.45,.6);if(skin){float fr=pow(1.-nv,2.);c+=al*vec3(1.,.55,.35)*pow(max(dot(V,-uL+N*.5),0.),2.)*.7+al*pow(1.-abs(dot(N,uL)),2.)*.18;c+=(.5+.5*cos(6.283*(nv*1.6+lp.x*.25+vec3(0.,.33,.67))))*fr*ridge*.22;}
for(int i=0;i<12;i++){vec3 d=uP[i].xyz-w;float l=length(d);float a=max(0.,1.-l/max(uP[i].w,1.));c+=al*uPc[i]*a*a*(.35+.65*max(dot(N,d/max(l,1.)),0.))*1.3;}
if(water>0.){vec2 uv=gl_FragCoord.xy/uRes;vec3 rf=vec3(0);float hit=0.;for(int i=1;i<=8;i++){vec4 s=texture(uPrev,uv+vec2(sin(w.z*.08+uT*3.)*.004,float(i)*.014));float lum=dot(s.rgb,vec3(.3,.6,.1));float h=smoothstep(.22,.5,lum)*(1.-hit)*(1.-float(i)/10.);rf+=s.rgb*h;hit+=h;}c+=rf*water*.55;}
if(!gnd)c+=pow(1.-nv,3.)*vec3(.12,.4,.55)*.6;
float fg=(.5+.5*sin(w.x*.009+uT*.35+sin(w.z*.007)))*(.5+.5*sin(w.z*.011-uT*.27));c=mix(c,vec3(.05,.09,.12),fg*fg*.3*(1.-smoothstep(0.,45.,w.y)));c=mix(c,vec3(.012,.028,.045),smoothstep(.55,1.5,length(w.xz-uC.xz)/uS)*.85);
o=vec4(c,clamp(em,0.,1.));}`;
const pr=g.createProgram();for(const[t,src]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const s=g.createShader(t);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(s));g.attachShader(pr,s)}
g.linkProgram(pr);g.useProgram(pr);const U={};for(const u of['uC','uEye','sR','sU','sF','uCam','uS','uDepth','uMap','uL','uRC','uTx','uT','uH','uP','uPc','uPrev','uRes'])U[u]=g.getUniformLocation(pr,u);
/* ---- cinematic post: bloom, depth of field, film grade, grain, vignette, letterbox ---- */
const prog=(vs,fs)=>{const q=g.createProgram();for(const[t,x]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const o=g.createShader(t);g.shaderSource(o,x);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));g.attachShader(q,o)}g.linkProgram(q);return q};
const QV=`#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`;
const blur=prog(QV,`#version 300 es
precision mediump float;in vec2 v;uniform sampler2D a;uniform vec2 d;uniform float br;out vec4 o;
void main(){vec3 s=vec3(0);float t=0.;for(int i=-6;i<=6;i++){float w=exp(-float(i*i)/16.);vec4 c=texture(a,v+d*float(i));s+=c.rgb*mix(1.,c.a,br)*w;t+=w;}o=vec4(s/t,1);}`);
const comp=prog(QV,`#version 300 es
precision highp float;in vec2 v;uniform sampler2D a,b;uniform vec2 px,mv,kp;uniform float time,hq;uniform highp sampler2D dp;out vec4 o;
float Z(vec2 u){return 20.0050025/(1.00050025-(texture(dp,u).r*2.-1.));}
float shade(){float z=Z(v),ao=0.,cs=0.;for(int i=0;i<8;i++){float q=float(i)*2.39996,r=(4.+float(i)*2.)/z;float d=z-Z(v+vec2(cos(q),sin(q))*r*kp);ao+=step(1.5,d)*(1.-smoothstep(10.,40.,d));}
for(int i=1;i<=8;i++){float t=float(i)*3.;float ray=z-.45*t;float d=ray-Z(v+vec2(-.52,.73)*kp*t/z);if(d>1.5&&d<14.){cs=1.;break;}}return (1.-ao/8.*.6)*(1.-cs*.35);}
void main(){float f=smoothstep(.2,.5,abs(v.y-.48));vec3 c=texture(a,v).rgb;
if(f>0.){vec3 s=c;for(int i=0;i<8;i++){float q=float(i)*.7854;s+=texture(a,v+vec2(cos(q),sin(q))*px*f*3.).rgb;}c=s/9.;}
float ml=length(mv);if(ml>.0015){vec3 s=c;for(int i=1;i<6;i++)s+=texture(a,v-mv*(float(i)/5.-.5)).rgb;c=mix(c,s/6.,.75);}
if(hq>.5){c*=shade();c+=texture(b,v).rgb*.9;}c*=1.15;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(1./2.2));float ry=v.x*.8+v.y*.6;c+=vec3(.55,.75,.85)*pow(.5+.5*sin(ry*17.+time*.6283),4.)*(.5+.5*sin(ry*41.-time*1.2566))*smoothstep(.2,1.,v.y)*.09;
c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.6)*.95;
float l=dot(c,vec3(.21,.72,.07));c*=mix(vec3(.82,1.02,1.14),vec3(1.14,1.02,.86),smoothstep(.1,.75,l));
c*=1.-.55*pow(length((v-.5)*vec2(1.25,1.05)),2.6);
c+=(fract(sin(dot(v*913.+fract(time),vec2(12.99,78.23)))*43758.5)-.5)*.05;
if(abs(v.y-.5)>.47)c=vec3(0);o=vec4(c,1);}`);
const HDR=!!g.getExtension('EXT_color_buffer_float'),CF=HDR?g.RGBA16F:g.RGBA8;
const tx=(w,h)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,CF,w,h);for(const[k,x]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,x);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f}};
let T=null;
function targets(w,h){if(T&&T.w===w&&T.h===h)return;if(T){g.deleteTexture(T.dt);for(const o of[T.full,T.a,T.b]){g.deleteTexture(o.t);g.deleteFramebuffer(o.f)}g.deleteFramebuffer(T.ms);T.rb.forEach(r=>g.deleteRenderbuffer(r))}
const ms=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,ms);const n=Math.min(4,g.getParameter(g.MAX_SAMPLES));
const rb=[[CF,g.COLOR_ATTACHMENT0],[g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]].map(([fm,at])=>{const r=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,r);g.renderbufferStorageMultisample(g.RENDERBUFFER,n,fm,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,at,g.RENDERBUFFER,r);return r});
const qw=Math.max(1,w>>2),qh=Math.max(1,h>>2);T={w,h,qw,qh,ms,rb,full:tx(w,h),a:tx(qw,qh),b:tx(qw,qh)};const dt=g.createTexture();g.bindTexture(g.TEXTURE_2D,dt);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,w,h);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST);g.bindFramebuffer(g.FRAMEBUFFER,T.full.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,dt,0);T.dt=dt}
function post(t){const{w,h,qw,qh}=T;g.bindFramebuffer(g.READ_FRAMEBUFFER,T.ms);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,T.full.f);g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT,g.NEAREST);
g.disable(g.DEPTH_TEST);g.bindVertexArray(null);g.useProgram(blur);
const run=(src,dst,dx,dy,br)=>{g.bindFramebuffer(g.FRAMEBUFFER,dst.f);g.viewport(0,0,qw,qh);g.bindTexture(g.TEXTURE_2D,src.t);g.uniform2f(g.getUniformLocation(blur,'d'),dx,dy);g.uniform1f(g.getUniformLocation(blur,'br'),br);g.drawArrays(g.TRIANGLES,0,3)};
if(CFG.gfx){run(T.full,T.a,1/qw,0,1);run(T.a,T.b,0,1/qh,0)}
g.useProgram(comp);const u=n=>g.getUniformLocation(comp,n);g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,T.dt);g.uniform1i(u('dp'),3);g.uniform2f(u('kp'),KP[0],KP[1]);g.uniform1f(u('hq'),CFG.gfx?1:0);
g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.useProgram(comp);
g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,T.b.t);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,T.full.t);
g.uniform1i(g.getUniformLocation(comp,'b'),1);g.uniform2f(g.getUniformLocation(comp,'px'),1/w,1/h);g.uniform1f(g.getUniformLocation(comp,'time'),t%10);g.uniform2f(g.getUniformLocation(comp,'mv'),MV[0],MV[1]);g.drawArrays(g.TRIANGLES,0,3)}
/* ---- procedural meshes ---- */
const ball=(nx,ny,f)=>{const v=[],pt=(i,j)=>{const a=i/nx*6.2832,b=j/ny*3.14159,d=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)],r=f?f(i%nx,j):1;return[d.map(x=>x*r),d]};
for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const[p,n]=pt(i+a,j+b);v.push(...p,...n)}return v};
const tri=(v,a,b,c)=>{const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const p of[a,b,c])v.push(...p,...n)};
const plant=(seed,n,h,sp,wd)=>{const v=[],R=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(seed*991+7);for(let i=0;i<n;i++){const a=i*2.39996,l=.6+R()*.4,dx=Math.cos(a),dz=Math.sin(a),mid=[dx*sp*l*.5,h*l,dz*sp*l*.5],tip=[dx*sp*l,h*l*(.45+R()*.4),dz*sp*l],s=[-dz*wd,0,dx*wd];
const L=mid.map((x,j)=>x+s[j]),Q=mid.map((x,j)=>x-s[j]);tri(v,[0,0,0],L,Q);tri(v,L,tip,Q)}return v};
const quad=[];tri(quad,[-1,0,-1],[-1,0,1],[1,0,1]);tri(quad,[-1,0,-1],[1,0,1],[1,0,-1]);for(let i=3;i<quad.length;i+=6){quad[i]=0;quad[i+1]=1;quad[i+2]=0}
const wall=[];for(let i=0;i<96;i++){const a=i/96*6.2832,b=(i+1)/96*6.2832,p=(t,y)=>[Math.cos(t),y,Math.sin(t)];tri(wall,p(a,0),p(b,0),p(b,1));tri(wall,p(a,0),p(b,1),p(a,1))}
const cube=[],gem=[],torus=[];
for(const ax of[0,1,2])for(const d of[-1,1]){const p=(u,v)=>{const q=[0,0,0];q[ax]=d;q[(ax+1)%3]=u;q[(ax+2)%3]=v*d;return q};tri(cube,p(-1,-1),p(1,-1),p(1,1));tri(cube,p(-1,-1),p(1,1),p(-1,1))}
for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1]){const a=[x,0,0],b=[0,y,0],c=[0,0,z];x*y*z>0?tri(gem,a,b,c):tri(gem,a,c,b)}
/* ring across the body: its axis is local x */
for(let i=0;i<20;i++)for(let j=0;j<8;j++){const pt=(a,b)=>{const u=a*.31416,v=b*.7854,n=[Math.sin(v),Math.cos(u)*Math.cos(v),Math.sin(u)*Math.cos(v)];return[[n[0]*.2,Math.cos(u)*.9+n[1]*.2,Math.sin(u)*.9+n[2]*.2],n]};
for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const[p,n]=pt(i+a,j+b);torus.push(...p,...n)}}
const mesh=v=>{const vao=g.createVertexArray();g.bindVertexArray(vao);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);
for(let i=0;i<2;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,24,i*12)}
const ib=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,ib);[3,3,1,3,2].forEach((sz,i)=>{g.enableVertexAttribArray(i+2);g.vertexAttribPointer(i+2,sz,g.FLOAT,false,48,[0,12,24,28,40][i]);g.vertexAttribDivisor(i+2,1)});
return{vao,ib,count:v.length/6,d:[]}};
const M={skin:mesh(ball(24,15)),ball:mesh(ball(14,9)),food:mesh(ball(8,6)),rock:mesh(ball(7,5,(i,j)=>.7+((i*37+j*91)%10)/18)),grass:mesh(plant(1,14,1,.6,.07)),fern:mesh(plant(2,11,.7,1.1,.18)),bush:mesh(plant(3,22,1,.8,.24)),cube:mesh(cube),gem:mesh(gem),ring:mesh(torus),spark:mesh(ball(6,4)),debris:mesh(cube),ground:mesh(quad),wall:mesh(wall)};
const add=(m,x,y,z,sx,sy,sz,rot,col,rough,em)=>m.d.push(x,y,z,sx,sy,sz,rot,col[0],col[1],col[2],rough,em);
/* ---- shadow map ---- */
const SZ=2048,tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,SZ,SZ);
for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE]])g.texParameteri(g.TEXTURE_2D,k,v);
const fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,tex,0);
const nz=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},L=nz([-.5,.75,-.35]),F=L.map(x=>-x),Rt=nz([-F[2],0,F[0]]),Up=[Rt[1]*F[2]-Rt[2]*F[1],Rt[2]*F[0]-Rt[0]*F[2],Rt[0]*F[1]-Rt[1]*F[0]];
const P=.98,cp=Math.cos(P),sp=Math.sin(P),TF=Math.tan(.35);let eye=[0,1,0],fl=1;
const hex=(c,dl)=>{let h,s,l;if(c<100){[h,s,l]=PAL[c%PAL.length]}else{h=(c-100)%360;s=100;l=55}l=Math.max(4,Math.min(96,l+(dl||0)))/100;const a=s/100*Math.min(l,1-l);return[0,8,4].map(n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))})};
function proj(x,y,h){const rx=x-eye[0],ry=(h||0)-eye[1],rz=y-eye[2],z=Math.max(1,-ry*sp-rz*cp);return[W/2+fl*rx/z,H/2-fl*(ry*cp-rz*sp)/z]}
/* ---- particle system: fixed cap; driven by game state, so it also works for the guest phone ---- */
let GP=[],PS=[],last=0,seen=new Map();const rnd=(a,b)=>a+Math.random()*(b-a);
function emit(n,o){for(let i=0;i<n&&PS.length<900;i++){const a=rnd(0,6.283),v=rnd(.3,1)*o.v,l=rnd(.5,1)*o.life;if(!o.solid){if(GP.length<1500)GP.push([o.x,o.h,o.y,Math.cos(a)*v,rnd(.4,1)*o.up,Math.sin(a)*v,last%600,o.col[0],o.col[1],o.col[2],-10-l,o.s*rnd(.6,1.3),l]);continue}
PS.push({x:o.x+rnd(-4,4),h:o.h,y:o.y+rnd(-4,4),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:rnd(.4,1)*o.up,g:o.g,l,L:l,s:o.s*rnd(.6,1.3),col:o.col,solid:o.solid,rot:a})}}
function particles(S,dt){if(S.t-last>.5||S.t<last){PS=[];seen.clear()}last=S.t;
for(const s of S.snakes){const p=seen.get(s.id),h=s.segs[0],r=radm(s.m),col=hex(s.c,8);
if(p&&dt){if(p.alive&&!s.alive){for(let i=0;i<s.segs.length;i+=Math.max(1,s.segs.length/16|0)){const q=s.segs[i];emit(4,{x:q.x,y:q.y,h:r,v:170,up:260,g:600,life:1.3,s:r*.3,col,solid:1})}
emit(90,{x:h.x,y:h.y,h:r,v:330,up:240,g:250,life:.9,s:4,col:[1,.75,.3]})}
else if(s.alive){if(s.m>p.m+.2)emit(5,{x:h.x,y:h.y,h:r*1.6,v:70,up:110,g:200,life:.5,s:2.6,col})
if(s.b&&Math.random()<dt*45){const q=s.segs[s.segs.length-1];emit(2,{x:q.x,y:q.y,h:r*.7,v:35,up:50,g:-20,life:.7,s:r*.22,col})}}}
seen.set(s.id,{alive:s.alive,m:s.m})}
for(const m of S.mg)if(Math.random()<dt*14)emit(1,{x:m.x,y:m.y,h:20,v:26,up:60,g:-10,life:1.1,s:2.8,col:m.k===1?[1,.82,.2]:[.25,.66,1]});
if(Math.random()<dt*12)emit(1,{x:cam.x+rnd(-1,1)*W/2/S.z,y:cam.y+rnd(-1,1)*H/2/S.z,h:rnd(10,70),v:14,up:12,g:-3,life:4,s:2,col:[.6,.95,.45]});
for(let i=PS.length-1;i>=0;i--){const p=PS[i];p.l-=dt;if(p.l<=0){PS.splice(i,1);continue}p.vh-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;
if(p.h<p.s){p.h=p.s;p.vh*=-.45;p.vx*=.7;p.vy*=.7}p.rot+=dt*4;
const k=Math.min(1,p.l/p.L*1.8),z=p.s*(p.solid?k:1);add(p.solid?M.debris:M.spark,p.x,p.h,p.y,z,z,z,p.rot,p.solid?p.col:p.col.map(v=>v*k),p.solid?.4:-1,p.solid?.3:0)}}
const AN=new Map();let sx=0,sv=0,q0=1,acc=0,fr=0;
function anim(s,dt){let a=AN.get(s.id);const h=s.segs[0],m=s.m;if(!a||!a.alive&&s.alive)AN.set(s.id,a={m,x:h.x,y:h.y,ph:0,wet:0,mo:0,wb:0,wv:0,near:0,b:[],alive:s.alive});
if(a.alive&&!s.alive&&Math.hypot(h.x-cam.x,h.y-cam.y)<600){sv+=260;window.sfx&&sfx(70,.5,h.x,'sawtooth')}a.alive=s.alive;if(!dt)return a;a.mo=m>a.m+.2?1:Math.max(0,a.mo-dt*3);
if(m>a.m+.2&&(!a.b.length||a.b[a.b.length-1]>5)){a.b.push(0);window.sfx&&sfx(180,.12,h.x)}a.m=m;a.b=a.b.map(v=>v+dt*38).filter(v=>v<s.segs.length);
a.ph+=Math.min(30,Math.hypot(h.x-a.x,h.y-a.y))*.07;a.x=h.x;a.y=h.y;const X=h.x,Y=h.y,inW=Math.sin(X*.006)+Math.sin(Y*.0071)+Math.sin((X+Y)*.0037)>1.9;
if(inW&&Math.random()<dt*22){emit(2,{x:X,y:Y,h:4,v:70,up:120,g:420,life:.5,s:2.4,col:[.35,.65,.8]});if(a.wet<.2)window.sfx&&sfx(520,.18,X,'triangle')}
a.wet=inW?1:Math.max(0,a.wet-dt*.18);return a}
let KP=[1,1],MV=[0,0],pc=null;
function tail(a,s,r,dt){const e=s.segs[s.segs.length-1],n=10,L=r*.28;if(!a.tl||Math.hypot(a.tl[0].x-e.x,a.tl[0].y-e.y)>80)a.tl=Array.from({length:n},()=>({x:e.x,y:e.y,px:e.x,py:e.y}));const T=a.tl;
if(dt){for(let i=1;i<n;i++){const p=T[i],vx=(p.x-p.px)*.9,vy=(p.y-p.py)*.9;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy}T[0].x=e.x;T[0].y=e.y;for(let k=0;k<3;k++)for(let i=1;i<n;i++){const p=T[i],q=T[i-1],dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy)||1;p.x=q.x+dx/d*L;p.y=q.y+dy/d*L}}return T}
function hit(a,s,all,dt){const h=s.segs[0],r=radm(s.m);let near=0;for(const o of all){if(o===s||!o.alive)continue;for(let i=0;i<o.segs.length;i+=4)if(Math.hypot(o.segs[i].x-h.x,o.segs[i].y-h.y)<(r+radm(o.m))*1.35){near=1;break}}if(near&&!a.near){a.wv=2.6;window.sfx&&sfx(110,.15,h.x,'square')}a.near=near;a.wv+=(-a.wb*220-a.wv*9)*dt;a.wb+=a.wv*dt}
function tongue(h,ang,r,tx,ty,len){const n=4,L=len/n,J=[];for(let i=0;i<=n;i++)J.push([h.x+Math.cos(ang)*(r*.8+L*i),h.y+Math.sin(ang)*(r*.8+L*i)]);const root=J[0].slice(),pull=(a,b)=>{const dx=a[0]-b[0],dy=a[1]-b[1],d=Math.hypot(dx,dy)||1;a[0]=b[0]+dx/d*L;a[1]=b[1]+dy/d*L};
for(let k=0;k<3;k++){J[n]=[tx,ty];for(let i=n-1;i>=0;i--)pull(J[i],J[i+1]);J[0]=root.slice();for(let i=1;i<=n;i++)pull(J[i],J[i-1])}return J}
function flush(){const now=last%600;GP=GP.filter(p=>(now-p[6]+600)%600<p[12]);for(const p of GP)M.spark.d.push(...p.slice(0,12))}
function seek0(s,r,food){const h=s.segs[0],c=Math.cos(s.a),n=Math.sin(s.a);let m=0;for(const f of food){const dx=f.x-h.x,dy=f.y-h.y,l=Math.hypot(dx,dy);if(l<r*4&&dx*c+dy*n>l*.7)m=Math.max(m,1-l/(r*4))}return m}
function draw(S){const{t,z,RC,snakes,food,mg}=S,d=Math.min(devicePixelRatio||1,1.5)*q0,w=Math.round(W*d),h=Math.round(H*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
if(S.dt){acc+=S.dt;if(++fr>=90){const av=acc/fr;q0=av>.024?Math.max(.6,q0-.15):av<.018?Math.min(1,q0+.1):q0;acc=fr=0}sv+=(-sx*180-sv*12)*S.dt;sx+=sv*S.dt}
fl=H/2/TF;const D=fl/z;eye=[cam.x+sx,D*sp,cam.y+D*cp];
const hw=W/2/z*1.5+80,hh=H/2/z*1.7+80,vis=(x,y)=>Math.abs(x-cam.x)<hw&&Math.abs(y-cam.y)<hh;
for(const k in M)M[k].d.length=0;
add(M.ground,cam.x,0,cam.y,hw*2,1,hh*2,0,[.09,.17,.15],.95,-1);
add(M.wall,0,0,0,RC,28+4*Math.sin(t*3),RC,0,[1,.16,.16],.4,.7);
const G=130;for(let i=Math.floor((cam.x-hw)/G);i*G<cam.x+hw;i++)for(let j=Math.floor((cam.y-hh)/G);j*G<cam.y+hh;j++){if(fh(i,j,0)>.6)continue;const x=(i+fh(i,j,1))*G,y=(j+fh(i,j,2))*G;if(Math.hypot(x,y)>RC-20)continue;
const k=fh(i,j,5)*10|0,s=18+fh(i,j,3)*22,a=fh(i,j,4)*6.28,gr=[.14+fh(i,j,6)*.15,.42+fh(i,j,7)*.25,.24];
if(k<4)add(M.grass,x,0,y,s,s*1.2,s,a,gr,4.6,0);else if(k<6)add(M.fern,x,0,y,s,s,s,a,gr,4.5,0);else if(k<8){add(M.bush,x,0,y,s,s,s,a,gr,4.5,0);if(k===7)for(let q=0;q<4;q++)add(M.food,x+Math.cos(a+q*1.6)*s*.45,s*.9,y+Math.sin(a+q*1.6)*s*.45,3.5,3.5,3.5,0,[.8,.6,.9],.5,.15)}
else add(M.rock,x,s*.25,y,s*.8,s*.55,s*.7,a,[.36,.42,.44],.85,0)}
for(const f of food){if(!vis(f.x,f.y))continue;const r=3.6+Math.min(f.v,8)*1.5,ph=f.x*.013+f.y*.017;add(M.food,f.x,r+4+Math.sin(t*3+ph)*2,f.y,r,r,r,0,hex(f.c),.25,.55)}
for(const m of mg)add(M.ball,m.x,26+Math.sin(t*3+m.x)*4,m.y,18,18,18,0,m.k===1?[1,.82,.2]:[.25,.66,1],.2,.5);
for(const s of snakes){if(!s.alive)continue;const r=radm(s.m),n=s.segs.length,sk=s.sk|0,step=Math.max(1,Math.floor(r*.35/8)),a=anim(s,S.dt),A=hex(s.c),D=hex(s.c,-24),Lg=hex(s.c,18),Dk=hex(s.c,-42),em=s.b?.35:0;
/* skins in 3D: 0 classic, 1 striped, 2 dotted, 3 rainbow, 4 diamonds, 5 neon, 6 cubes */
const hi=q0>.8&&Math.hypot(s.segs[0].x-cam.x,s.segs[0].y-cam.y)<420;
for(let i=n-1;i>=0;i-=step){let q=s.segs[i];if(!vis(q.x,q.y))continue;const u=i/step|0;let R=r*(i>n*.72?1-(i-n*.72)/(n*.28)*.45:1);const p=s.segs[i-1]||s.segs[0],an=i?Math.atan2(p.y-q.y,p.x-q.x):s.a;
for(const b of a.b)R*=1+.32*Math.exp(-(i-b)*(i-b)/7);R*=1+.025*Math.sin(t*3-i*.25)+a.wb*Math.sin(t*28-i*.6)*Math.exp(-i/14);
const wv=Math.sin(i*.32-a.ph)*r*.22*Math.min(1,i/10);q={x:q.x-Math.sin(an)*wv,y:q.y+Math.cos(an)*wv};
const body=(mesh,col,sx,sy,sz,rg,e)=>add(mesh,q.x,r,q.y,sx,sy,sz,an,col,2+Math.max(.1,rg*(1-.65*a.wet)),e+em);
if(sk===1){const dk=(u/3|0)%2;body(hi?M.skin:M.ball,dk?D:A,R,R,R,.35,0)}
else if(sk===3){body(M.ball,hex(100+((u*7+t*80)|0)%360),R,R,R,.25,.15)}
else if(sk===4){body(M.gem,u%2?A:Lg,R*1.45,R*1.2,R*1.2,.12,.08)}
else if(sk===5){body(M.ball,Dk,R*.85,R*.85,R*.85,.2,0);if(u%2===0)body(M.ring,A,R,R,R,.3,1.1)}
else if(sk===6){body(M.cube,u%2?A:Lg,R*.72,R*.82,R*.82,.3,0)}
else body(hi?M.skin:M.ball,A,R,R,R,.35,0);
if(sk===0&&u%2===0)add(M.food,q.x,r+R*.72,q.y,R*.55,R*.34,R*.55,an,Lg,.25,em);
if(sk===2&&u%3===0){add(M.food,q.x,r+R*.82,q.y,R*.46,R*.24,R*.46,an,D,.3,em);add(M.food,q.x,r+R*1.02,q.y,R*.18,R*.12,R*.18,an,Lg,.2,em+.2)}}
hit(a,s,snakes,S.dt||0);const tv=tail(a,s,r,S.dt);for(let i=1;i<tv.length;i++){const p=tv[i],z=r*.55*(1-i/tv.length*.85);if(vis(p.x,p.y))add(M.ball,p.x,z,p.y,z,z,z,0,A,2.3,em)}
{const mo=Math.max(a.mo,seek0(s,r,food));if(mo>.05){const h=s.segs[0],c0=Math.cos(s.a),s0=Math.sin(s.a),f=r*.82;add(M.ball,h.x+c0*f,r*.78,h.y+s0*f,r*.42,r*.5*mo,r*.66*mo,s.a,[.35,.02,.06],.3,.1);for(const e of[-1,1])add(M.gem,h.x+c0*(f+r*.3)-s0*r*.3*e*mo,r*.95,h.y+s0*(f+r*.3)+c0*r*.3*e*mo,r*.07,r*.22*mo,r*.07,s.a,[1,.98,.9],.2,.2)}}
const tg=Math.sin(t*2.4+(s.id|0)*1.7),h0=s.segs[0];let ax=h0.x+Math.cos(s.a+Math.sin(t*14)*.25)*r*3,ay=h0.y+Math.sin(s.a+Math.sin(t*14)*.25)*r*3,best=r*6,seek=0;for(const f of food){const dx=f.x-h0.x,dy=f.y-h0.y,l=Math.hypot(dx,dy);if(l<best&&dx*Math.cos(s.a)+dy*Math.sin(s.a)>l*.6){best=l;ax=f.x;ay=f.y;seek=1}}
if(tg>.55||seek){const J=tongue(h0,s.a,r,ax,ay,r*1.6);for(let i=1;i<J.length;i++){const p=J[i-1],q=J[i],d=Math.hypot(q[0]-p[0],q[1]-p[1]);add(M.cube,(p[0]+q[0])/2,r*.8,(p[1]+q[1])/2,d/2+1,r*.05,r*(.12-i*.015),Math.atan2(q[1]-p[1],q[0]-p[0]),[1,.2,.35],.3,.4)}}
const q=s.segs[0],ca=Math.cos(s.a),sa=Math.sin(s.a);for(const e of[-1,1]){const x=q.x+ca*r*.55-sa*r*.48*e,y=q.y+sa*r*.55+ca*r*.48*e;
add(M.food,x,r*1.65,y,r*.34,r*.34,r*.34,0,[1,1,1],.15,.15);let gx=ca,gy=sa,bd=(r*14)**2;for(const f of food){const dx=f.x-q.x,dy=f.y-q.y,l=dx*dx+dy*dy;if(l<bd&&dx*ca+dy*sa>0){bd=l;const h=Math.sqrt(l)||1;gx=dx/h;gy=dy/h}}add(M.food,x+gx*r*.22,r*1.72,y+gy*r*.22,r*.18,r*.18,r*.18,0,[.02,.02,.03],.1,0)}}
particles(S,S.dt);flush();g.useProgram(pr);targets(w,h);
const sz=Math.max(hw,hh)*1.1;
g.uniform3f(U.uC,cam.x,0,cam.y);g.uniform3fv(U.uEye,eye);g.uniform3fv(U.sR,Rt);g.uniform3fv(U.sU,Up);g.uniform3fv(U.sF,F);g.uniform3fv(U.uL,L);
g.uniform4f(U.uCam,2*fl/W,2*fl/H,cp,sp);g.uniform1f(U.uS,sz);g.uniform1f(U.uRC,RC);g.uniform1f(U.uTx,1/SZ);g.uniform1i(U.uMap,0);g.uniform1f(U.uT,t%600);const P4=new Float32Array(48),PC=new Float32Array(36),ls=[];for(const m of mg)ls.push([m.x,30,m.y,220,m.k===1?[1,.7,.15]:[.2,.55,1]]);for(const s of snakes)if(s.alive)ls.push([s.segs[0].x,radm(s.m),s.segs[0].y,radm(s.m)*7,hex(s.c)]);for(const f of food)if(vis(f.x,f.y))ls.push([f.x,10,f.y,55,hex(f.c)]);
const dc=l=>Math.hypot(l[0]-cam.x,l[2]-cam.y)-l[3];ls.sort((a,b)=>dc(a)-dc(b)).slice(0,12).forEach((l,i)=>{P4.set(l.slice(0,4),i*4);PC.set(l[4],i*3)});g.uniform4fv(U.uP,P4);g.uniform3fv(U.uPc,PC);g.uniform2f(U.uRes,w,h);g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,T.full.t);g.uniform1i(U.uPrev,2);g.activeTexture(g.TEXTURE0);
MV=pc&&S.dt?[(cam.x-pc[0])*z/W*1.6,-(cam.y-pc[1])*z/H*1.3].map(v=>Math.max(-.02,Math.min(.02,v))):[0,0];pc=[cam.x,cam.y];KP=[fl/W,fl/H];const hd=new Float32Array(24);snakes.filter(s=>s.alive&&vis(s.segs[0].x,s.segs[0].y)).slice(0,8).forEach((s,i)=>hd.set([s.segs[0].x,s.segs[0].y,radm(s.m)],i*3));g.uniform3fv(U.uH,hd);g.enable(g.DEPTH_TEST);
for(const k in M){const m=M[k];g.bindBuffer(g.ARRAY_BUFFER,m.ib);g.bufferData(g.ARRAY_BUFFER,new Float32Array(m.d),g.DYNAMIC_DRAW)}
const pass=skip=>{for(const k in M){const m=M[k];if(!m.d.length||m===M.spark||skip&&(m===M.ground||m===M.wall))continue;g.bindVertexArray(m.vao);g.drawArraysInstanced(g.TRIANGLES,0,m.count,m.d.length/12)}};
g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,SZ,SZ);g.clear(g.DEPTH_BUFFER_BIT);g.uniform1f(U.uDepth,1);pass(true);
g.bindFramebuffer(g.FRAMEBUFFER,T.ms);g.bindTexture(g.TEXTURE_2D,tex);g.viewport(0,0,w,h);g.clearColor(.001,.001,.002,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform1f(U.uDepth,0);pass(false);
const sm=M.spark;if(sm.d.length){g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);g.bindVertexArray(sm.vao);g.drawArraysInstanced(g.TRIANGLES,0,sm.count,sm.d.length/12);g.depthMask(true);g.disable(g.BLEND)}
post(S.t)}
return{draw,proj}})();
