// AESA radar against a jet (#lab/radar): the airspace (search, detect, track, one pulse out and back) and the array face
// (module phases, electrons, and the summed E, H and power). Maths: src/radar.ts; the GLSL repeats arrayFactor() and fieldAt().
import * as T from "three";
import "./radar.css";
import { C as LIGHT } from "../units";
import { RADAR, PULSE_FS, boxShare, detectChance, dopplerHz, dopplerSpectrum, echoW, faceFieldVm, fieldAt, foldHz, halfChanceRangeM, horizonKm, makeArray, noiseW, pattern, pulseSpectrum, rangeDopplerMap, rangeProfile, separatedBy, sentSpectrum, shiftSpectrum, FAST_RATE, RANGE_BOX_KM, snr, threshold, type AesaArray, type Echo, type UV } from "../radar";

const PI = Math.PI, D = PI / 180;
const HTML = `<div class="rd-wrap"><div id="left">
<div id="view"><div class="bar" id="tabs"><button id="tAir" aria-pressed="true">Airspace</button><button id="tArr" aria-pressed="false">Array face</button></div>
<div class="bar" id="cams"><button data-c="p" aria-pressed="true">Perspective</button><button data-c="s" aria-pressed="false">Side</button><button data-c="t" aria-pressed="false">Top</button></div>
<div id="say" aria-live="polite"><b id="st">Starting</b><span id="st2"></span><small id="clk"></small></div></div>
<div id="scopes" data-g="fft"><div id="gsel" role="group" aria-label="Graph"><button data-g="range">Range</button><button data-g="fft" data-f="sh">Shift</button><button data-g="fft" data-f="dop">Doppler</button><button data-g="fft" data-f="pul">Pulse</button><button data-g="fft" data-f="map">Map</button></div><figure class="g-range"><figcaption>Range (time domain), dB over noise</figcaption><canvas id="asc" aria-label="Receiver trace"></canvas></figure><figure class="g-fft"><figcaption><span id="fcap">FFT, dBm</span><span id="fsel" role="group" aria-label="FFT of"><button data-f="sh">Shift</button><button data-f="dop">Doppler</button><button data-f="pul">Pulse</button><button data-f="map">Map</button></span></figcaption><canvas id="spc" aria-label="Live FFT spectrum"></canvas></figure><figure><figcaption>Operator display</figcaption><canvas id="ppi" aria-label="Sector display"></canvas></figure></div>
</div>
<div id="panel">
<h1>AESA radar</h1>
<div class="rd-row" id="act"><button id="pulse" class="go">Follow one pulse</button><button id="play">Pause</button><button id="again">Restart run</button></div>
<div id="pt" role="group" aria-label="Control groups"><button data-t="jet-s">Jet</button><button data-t="jet2-s" class="two" hidden>Jet 2</button><button data-t="radar-s">Radar</button><button data-t="slice-s">Slicer</button><button data-t="nums-s">Numbers</button><button data-t="about">About</button></div>
<section id="nums-s"><dl id="nums"></dl></section>
<section id="jet-s"><div class="g">
<label class="full">Targets<select id="tgt"><option value="one" selected>One jet</option><option value="range">Two jets, different range</option><option value="speed">Two jets, different speed</option><option value="dir">Two jets, different direction</option><option value="form">Tight formation, splits when close</option><option value="own">Two jets, my own gaps</option></select></label>
<label>Radar cross-section<select id="rcs"><option value="40">Airliner, 40 m²</option><option value="5" selected>Fighter, 5 m²</option><option value="1">Small fighter, 1 m²</option><option value="0.01">Stealthy, 0.01 m²</option></select></label>
<label>Distance <output id="oR"></output><input type="range" id="dist" min="8" max="118" step="0.5" value="112"></label>
<label>Height <output id="oH"></output><input type="range" id="alt" min="0.1" max="15" step="0.1" value="9"></label>
<label>Speed <output id="oV"></output><input type="range" id="spd" min="100" max="700" step="10" value="300"></label>
</div></section>
<section id="jet2-s"><div class="g">
<label>Graphs follow<select id="fol"><option value="0">Jet 1</option><option value="1">Jet 2</option></select></label>
<label>Range gap <output id="oG"></output><input type="range" id="gap" min="-30" max="30" step="0.1" value="15"></label>
<label>Side gap <output id="oS"></output><input type="range" id="side" min="0" max="20" step="0.1" value="0"></label>
<label>Extra speed <output id="oX"></output><input type="range" id="dv" min="-30" max="30" step="0.5" value="0"></label>
<p class="full">Gaps are measured from jet 1.</p>
</div></section>
<section id="radar-s"><div class="g">
<label>Array size<select id="n"><option value="8">8 × 8 modules</option><option value="16">16 × 16 modules</option><option value="32" selected>32 × 32 modules</option></select></label>
<label>Module power <output id="oP"></output><input type="range" id="pw" min="1" max="20" step="1" value="10"></label>
<label class="ck"><input type="checkbox" id="tap">Low side lobes</label>
<label>Beam control<select id="mode"><option value="auto">Automatic</option><option value="man">I steer the beam</option></select></label>
<label class="man" hidden>Azimuth <output id="oA"></output><input type="range" id="az" min="-60" max="60" step="0.5" value="0"></label><label class="man" hidden>Elevation <output id="oE"></output><input type="range" id="el" min="0" max="60" step="0.5" value="10"></label>
<label>Airspace clock<select id="rate"><option value="1">Real time</option><option value="10" selected>10 times faster</option><option value="30">30 times faster</option></select></label>
</div></section>
<section id="slice-s"><div class="g">
<label class="ck"><input type="checkbox" id="cutOn" checked>Show the cut plane</label>
<label class="arrc" hidden>Cut direction<select id="cdir"><option value="h">Horizontal</option><option value="v">Vertical</option><option value="f">Facing the array</option></select></label>
<label><span id="cutL">Cut azimuth</span> <output id="oC"></output><input type="range" id="cut" min="-60" max="60" step="0.5" value="0"></label>
<label class="arrc" hidden>Paint<select id="field"><option value="0">Electric field, V/m</option><option value="1">Magnetic field, A/m</option><option value="2">Power flow, W/m²</option></select></label><label class="ck arrc" hidden><input type="checkbox" id="vec" checked>Direction arrows</label>
<p id="key" style="margin-top:8px"></p>
</div></section>
<section id="about"><h2>Try this</h2><ul>
<li>Pick the stealthy jet. A 500 times smaller echo shortens range only about 4.7 times, because range follows the fourth root.</li>
<li>Drop the jet to 0.1 km. At long range it sits below the radar horizon, whatever the power.</li>
<li>Halve the array width. You lose power, transmit gain and receive gain together, so range falls about 2.8 times.</li></ul>
<h2>Two jets</h2>
<p>Pick a scenario under Jet, or set your own gaps for jet 2. The radar tells two jets apart if they differ by more than 3 km in range (half the 20 µs pulse), one beam width in direction, or one FFT step in speed (about 1 m/s with 16 pulses, 0.25 m/s with 64). Otherwise it sees one echo. Try 15 m/s of extra speed: it folds onto the same spot and the two merge again.</p>
<p><b>Map</b> runs one Doppler FFT for every 3 km of range and stacks them: range up, Doppler across, one bright dot per jet. Its samples are weighted (Hann) to keep side lobes down. The graphs hold the beam on the jet you follow. When the radar can separate the jets, the model always matches each echo to the right track.</p>
<h2>The FFT graph</h2>
<p><b>Shift</b> puts the sent frequency and the echo on one true scale, ±50 kHz around 10 GHz. It needs a faster radar: 100,000 short pulses a second, as in a fighter radar’s high-rate mode (typical), with the same total energy. The cost, left out here, is that echoes from different ranges then overlap. </p>
<p><b>Doppler</b> takes one sample per pulse at the jet’s range (16 pulses, or 64 in track) and shows the jet’s speed as a spike. At 1,000 pulses a second it can only show ±500 Hz, so a 20 kHz shift is folded in. <b>Pulse</b> looks inside the 20 µs echo: a hump about 50 kHz wide around 10 GHz.</p>
<p>The box above shows the sent signal on its own scale, lined up with the received graph below. At 10 kW it is about 180 dB stronger than the echo, so one scale could not show both. On small screens the sent frequency is a line on the graph instead.</p>
<p>Both are live FFTs of simulated samples, echo plus random noise. More pulses in one FFT means narrower steps, so less noise in each: that is why the noise reads lower in Doppler.</p>
<h2>What the model includes</h2>
<p>10 GHz carrier (3 cm wave, typical of fighter and naval radars), half-wave module spacing, 20 µs pulses, 1,000 pulses a second, cross-sections are typical values, 16 pulses added per look and 64 in track, 3 dB noise figure, 6 dB losses. Detection uses a fluctuating (Swerling 1) echo with one false alarm per million cells.</p>
<p>Left out: ground clutter, weather, and jamming. Tracking ignores Doppler folding, which the FFT does show. The jet and radar site are drawn far larger than life; distances, angles and beam shapes are to scale.</p></section>
</div></div>`;

export function radarView(main: HTMLElement): () => void {
const root = document.createElement("div"); root.className = "radar"; root.innerHTML = HTML; main.replaceChildren(root);
const $=(i:string)=>root.querySelector<any>('#'+i)!,V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const THR=threshold(),TILT=RADAR.tiltRad,RMAX=120;
const db=(x:number)=>10*Math.log10(x),clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
const IDS=['rcs','alt','spd','n','pw','tap','mode','az','el','rate','cutOn','cdir','field','vec','fol'];
type View='air'|'arr';type Cut='h'|'v'|'f';
const S={view:'air' as View,cam:'p',pane:'jet-s',sw:0,play:!matchMedia('(prefers-reduced-motion:reduce)').matches,run:0,cutAir:null as number|null,cutArr:{h:0,v:0,f:10}};
const val=(i:string):any=>{const e=$(i);return e.type==='checkbox'?e.checked:e.tagName==='SELECT'&&isNaN(e.value)?e.value:+e.value};
/* ---------- array and radar maths ---------- */
let A:AesaArray,R50=1,cells:UV[]=[],frameS=1;
function arr(){A=makeArray(val('n'),val('pw'),val('tap'));R50=halfChanceRangeM(A,val('rcs'));
 cells=[];const st=A.beamU,v0=Math.sin(1.5*D-TILT);let r=0;
 for(let v=v0;v<Math.sin(12*D);v+=st,r++){const row:UV[]=[];for(let u=-.866;u<=.867;u+=st)if(u*u+v*v<.8)row.push([u,v]);cells.push(...(r%2?row.reverse():row))}
 frameS=cells.length*16*RADAR.priS}
/* array axes in the airspace: X right, Y up the face, Z boresight */
const AX=V(1,0,0),AY=V(0,Math.cos(TILT),Math.sin(TILT)),AZ=V(0,Math.sin(TILT),-Math.cos(TILT));
const toUV=(p:T.Vector3):[number,number,number]=>{const d=p.clone().normalize();return[d.dot(AX),d.dot(AY),d.dot(AZ)]};
const uv2=(p:T.Vector3):UV=>{const[u,v]=toUV(p);return[u,v]};
const dirAE=(a:number,e:any)=>V(Math.sin(a*D)*Math.cos(e*D),Math.sin(e*D),-Math.cos(a*D)*Math.cos(e*D));
const fromUV=(b:UV)=>{const w=Math.sqrt(Math.max(0,1-b[0]*b[0]-b[1]*b[1]));return AX.clone().multiplyScalar(b[0]).addScaledVector(AY,b[1]).addScaledVector(AZ,w)};
/* ---------- renderer and cameras ---------- */
const view=$('view');let R:T.WebGLRenderer;
try{R=new T.WebGLRenderer({antialias:true});}catch{$('st').textContent='This browser has 3D graphics turned off';return()=>{}}
R.setPixelRatio(Math.min(devicePixelRatio,2));view.prepend(R.domElement);
const pc=new T.PerspectiveCamera(40,1,.1,3000),oc=new T.OrthographicCamera(-1,1,1,-1,-1500,1500);
const rig={air:{t:V(8,-3,-50),th:.6,ph:.27,d:116},arr:{t:V(0,-3,8),th:1.02,ph:.42,d:42}};
const HOME={air:{t:V(8,-3,-50),d:118},arr:{t:V(0,-3,8),d:42}};
function cam(){const r=rig[S.view],w=view.clientWidth,h=view.clientHeight,a=w/h,k=S.view==='air'?Math.max(1,1.6/a):Math.max(1,1.25/a),d=r.d*k;
 if(S.cam==='p'){pc.aspect=a;pc.updateProjectionMatrix();pc.position.set(Math.sin(r.th)*Math.cos(r.ph),Math.sin(r.ph),Math.cos(r.th)*Math.cos(r.ph)).multiplyScalar(d).add(r.t);pc.up.set(0,1,0);pc.lookAt(r.t);return pc}
 const f=d*.42*(a<1?1/a*.75:1);oc.left=-f*a;oc.right=f*a;oc.top=f;oc.bottom=-f;oc.updateProjectionMatrix();oc.position.copy(r.t);
 if(S.cam==='s'){oc.up.set(0,1,0);oc.position.x+=1}else{oc.up.set(0,0,S.view==='air'?-1:1);oc.position.y+=1}
 oc.lookAt(r.t);return oc}
const pts=new Map();let pinch=0;
view.addEventListener('pointerdown',(e:any)=>{if(e.target!==R.domElement)return;R.domElement.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);pinch=0});
view.addEventListener('pointermove',(e:any)=>{const o=pts.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1],r=rig[S.view];pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size>1){const[a,b]=[...pts.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/q);pinch=q;return}
 if(S.cam==='p'&&!e.shiftKey){r.th-=dx*.006;r.ph=clamp(r.ph+dy*.005,.03,1.5)}
 else{const c=cam(),m=c.matrixWorld.elements,k=r.d*.0014;r.t.addScaledVector(V(m[0],m[1],m[2]),-dx*k).addScaledVector(V(m[4],m[5],m[6]),dy*k)}});
for(const n of['pointerup','pointercancel'])view.addEventListener(n,(e:any)=>{pts.delete(e.pointerId);pinch=0});
const zoom=(k:number)=>{const r=rig[S.view];r.d=clamp(r.d*k,S.view==='air'?12:6,S.view==='air'?320:90)};
view.addEventListener('wheel',(e:any)=>{if(e.target!==R.domElement)return;e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false});
function sky(a:string,b:string,c:string){const k=document.createElement('canvas');k.width=4;k.height=256;const g=k.getContext('2d')!,l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,a);l.addColorStop(.6,b);l.addColorStop(1,c);g.fillStyle=l;g.fillRect(0,0,4,256);const tx=new T.CanvasTexture(k);tx.colorSpace=T.SRGBColorSpace;return tx}
const lit=(s:T.Scene,x:number,y:number,z:number)=>{s.add(new T.HemisphereLight(0xffe2cc,0x16474f,2.3));const d=new T.DirectionalLight(0xffd9b0,2.7);d.position.set(x,y,z);s.add(d)};
const M=(c:number,o:T.MeshLambertMaterialParameters={})=>new T.MeshLambertMaterial({color:c,...o});
/* ---------- airspace scene (1 unit = 1 km) ---------- */
const air=new T.Scene();air.background=sky('#1b4a5c','#5d7f86','#e2a585');lit(air,-60,50,40);
const sea=new T.Mesh(new T.CircleGeometry(700,64),new T.MeshBasicMaterial({color:0x11505a}));sea.rotation.x=-PI/2;sea.position.y=-.25;air.add(sea);
{const s=new T.Shape(),c=[[-160,60]];for(let i=0;i<=40;i++){const x=-160+i*8;c.push([x,-6-9*Math.sin(i*.5)-6*Math.sin(i*1.31+1)-(x<-30?(-30-x)*.55:0)])}c.push([160,60]);c.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1]));
 const m=new T.Mesh(new T.ShapeGeometry(s),new T.MeshBasicMaterial({color:0xb98f68,side:2}));m.rotation.x=-PI/2;m.position.y=-.2;air.add(m);
 for(let i=0;i<16;i++){const h=.5+((i*37)%10)/9,k=new T.Mesh(new T.ConeGeometry(3+h*2.4,h*1.8,6),M(0x9a7454));k.position.set(-120+((i*61)%95),h*.8-.2,-12+((i*29)%44)-(i%3)*12);air.add(k)}}
const lineMat=(c:any,o:any)=>new T.LineBasicMaterial({color:c,transparent:true,opacity:o});
const poly=(p:any,m:any)=>new T.Line(new T.BufferGeometry().setFromPoints(p),m);
for(let r=30;r<=RMAX;r+=30)air.add(poly([...Array(81)].map((_,i)=>dirAE(-60+i*1.5,0).multiplyScalar(r).setY(0)),lineMat(0xffffff,.45)));
for(const a of[-60,-30,0,30,60])air.add(poly([V(0,0,0),dirAE(a,0).multiplyScalar(RMAX)],lineMat(0xffffff,.22)));
const bound=poly([...Array(61)].map(()=>V(0,0,0)),lineMat(0xffd968,.95));air.add(bound);
{const g=new T.Group(),b=new T.Mesh(new T.BoxGeometry(4.4,1.6,3),M(0xd8dcd6));b.position.set(0,.6,1.6);g.add(b);
 const p=new T.Mesh(new T.BoxGeometry(3.4,3.4,.35),M(0xf1f1ea));p.position.set(0,2,.3);p.rotation.x=TILT;g.add(p);
 const f=new T.Mesh(new T.PlaneGeometry(2.9,2.9,1,1),M(0x27474c,{side:2}));f.position.z=-.19;p.add(f);f.add(new T.LineSegments(new T.WireframeGeometry(new T.PlaneGeometry(2.9,2.9,8,8)),lineMat(0x7ee2c8,.5)));air.add(g)}
/* jet: generic twin-tail delta */
const jet=new T.Group();{const mt=M(0xe9edf0),dk=M(0x8d9ba3);
 const ex=(p:number[][],h:number)=>{const s=new T.Shape();p.forEach((q,i)=>i?s.lineTo(q[0],q[1]):s.moveTo(q[0],q[1]));return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false})};
 const wing=new T.Mesh(ex([[0,1.4],[.35,1],[2,-.9],[2,-1.25],[.6,-1.3],[.95,-2.1],[.95,-2.4],[0,-2],[-.95,-2.4],[-.95,-2.1],[-.6,-1.3],[-2,-1.25],[-2,-.9],[-.35,1]],.1),mt);wing.rotation.x=-PI/2;jet.add(wing);
 const bd=new T.Mesh(new T.LatheGeometry([[0,-2.2],[.3,-2.15],[.36,-1],[.38,.3],[.27,1.6],[.12,2.5],[0,3]].map(p=>new T.Vector2(p[0],p[1])),10),mt);bd.rotation.x=-PI/2;bd.scale.set(1.15,1,.8);jet.add(bd);
 const cn=new T.Mesh(new T.SphereGeometry(.24,10,8),M(0x1f3e4a));cn.scale.set(.8,.8,2.4);cn.position.set(0,.26,-1.2);jet.add(cn);
 for(const s of[-1,1]){const t=new T.Mesh(ex([[0,0],[.95,0],[1.05,.95],[.65,.95]],.05),dk);t.rotation.y=-PI/2;t.position.set(s*.5,.1,1.05);t.rotation.z=0;const g=new T.Group();g.add(t);jet.add(g)}
 }air.add(jet);const jet2=jet.clone();air.add(jet2);const jets=[jet,jet2];
const drop=poly([V(0,0,0),V(0,1,0)],lineMat(0xffffff,.6));air.add(drop);const drop2=poly([V(0,0,0),V(0,1,0)],lineMat(0xffffff,.6));air.add(drop2);const drops=[drop,drop2];
/* shared GLSL: true array factor, summed over every row and column */
const AFG=`uniform float N,tp;uniform vec2 b;uniform vec3 X,Y,Z;
float af(float d){float s=0.,q=0.;for(int i=0;i<32;i++){float k=float(i);if(k>=N)break;float x=k-(N-1.)*.5;float w=tp>.5?.3+.7*cos(3.14159*x/N):1.;s+=w*cos(3.14159*x*d);q+=w;}s/=q;return s*s;}
float pat(vec2 p){float c=1.-dot(p,p);return c<=0.?0.:af(p.x-b.x)*af(p.y-b.y)*sqrt(c);}`;
const U={N:{value:32},tp:{value:0},b:{value:new T.Vector2()},X:{value:AX},Y:{value:AY},Z:{value:AZ}};
const grid=(n:number)=>{const g=new T.PlaneGeometry(2,2,n,n);return g};
const LV=`uniform float rad,mode;varying float g;varying vec3 nn,vv;${AFG}
vec3 P(vec2 s){vec2 a=abs(s);vec2 p=b+s*(.10+.2*a+1.5*a*a*a*a);float l=length(p);if(l>.999)p*=.999/l;float q=l>.999?0.:pat(p);vec3 d=X*p.x+Y*p.y+Z*sqrt(max(0.,1.-dot(p,p)));return d*rad*(mode<.5?sqrt(q):1.);}
void main(){vec2 s=position.xy;vec2 a=abs(s);vec2 p=b+s*(.10+.2*a+1.5*a*a*a*a);g=length(p)>.999?0.:pat(p);vec3 w=P(s);vec3 e1=P(s+vec2(.004,0))-w,e2=P(s+vec2(0,.004))-w;nn=normalize(cross(e1,e2)+1e-9);vec4 m=viewMatrix*vec4(w,1.);vv=normalize(cameraPosition-w);gl_Position=projectionMatrix*m;}`;
const lobeM=new T.ShaderMaterial({uniforms:{...U,rad:{value:80},mode:{value:0},op:{value:1}},vertexShader:LV,fragmentShader:`uniform float op;varying float g;varying vec3 nn,vv;void main(){float f=pow(1.-abs(dot(normalize(nn),normalize(vv))),1.5);gl_FragColor=vec4(mix(vec3(.62,.36,1.),vec3(.88,.76,1.),f),op*(.3+.5*f));}`,transparent:true,depthWrite:false,side:2});
const lobe=new T.Mesh(grid(190),lobeM);lobe.frustumCulled=false;lobe.renderOrder=3;air.add(lobe);
const shells=[0,1,2,3].map(i=>{const m=new T.ShaderMaterial({uniforms:{...U,rad:{value:1},mode:{value:1}},vertexShader:LV,fragmentShader:`varying float g;void main(){gl_FragColor=vec4(.90,.80,1.,.8*smoothstep(.02,.9,g));}`,transparent:true,depthWrite:false,side:2});const s=new T.Mesh(grid(120),m);s.frustumCulled=false;s.renderOrder=4;s.visible=false;air.add(s);return s});
const echoes=[0,1,2,3].map(()=>{const m=new T.Mesh(new T.SphereGeometry(1,48,32),new T.ShaderMaterial({uniforms:{op:{value:1}},vertexShader:`varying vec3 n,v;void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(position);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform float op;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.5);gl_FragColor=vec4(1.,.85,.41,op*(.05+.8*f));}`,transparent:true,depthWrite:false,side:2}));m.visible=false;m.renderOrder=5;air.add(m);return m});
const HEAT=`vec3 heat(float t){t=clamp(t,0.,1.);vec3 a=vec3(.24,.14,.45),b=vec3(.50,.30,.82),c=vec3(.718,.49,1.),d=vec3(.96,.91,1.);return t<.33?mix(a,b,t*3.):t<.66?mix(b,c,(t-.33)*3.):mix(c,d,(t-.66)*3.);}`;
const sliceM=new T.ShaderMaterial({uniforms:{...U,eirp:{value:1}},vertexShader:`varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
 fragmentShader:`varying vec3 w;uniform float eirp;${AFG}${HEAT}void main(){float r=length(w);if(r>120.)discard;vec3 d=w/r;if(dot(d,Z)<=0.)discard;float s=eirp*pat(vec2(dot(d,X),dot(d,Y)))/(12.566*r*r*1e6);float t=(10.*log(s+1e-12)/2.3026+60.)/45.;gl_FragColor=vec4(heat(t),.10+.72*smoothstep(0.,.55,t));}`,transparent:true,depthWrite:false,side:2});
const sg=new T.PlaneGeometry(RMAX,45);sg.translate(RMAX/2,22.5,0);const slice=new T.Mesh(sg,sliceM);slice.renderOrder=2;air.add(slice);
const box=new T.Mesh(new T.TorusGeometry(4.4,.14,6,4),new T.MeshBasicMaterial({color:0x8ff0d0,depthTest:false}));box.renderOrder=9;box.visible=false;air.add(box);const box2=box.clone();air.add(box2);const boxes=[box,box2];
const plots=new T.InstancedMesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({color:0xffd968}),60);plots.count=0;plots.frustumCulled=false;air.add(plots);
/* ---------- array scene (1 unit = 1 wavelength = 3 cm) ---------- */
const nf=new T.Scene();nf.background=sky('#0a262c','#0f3a42','#1c5159');lit(nf,-10,20,-14);
const floor=new T.GridHelper(60,30,0x3c747c,0x23535b);floor.position.y=-9.5;nf.add(floor);
const mod=new T.InstancedMesh(new T.BoxGeometry(.43,.43,1.3),new T.MeshLambertMaterial(),1024),rod=new T.InstancedMesh(new T.BoxGeometry(.05,.44,.05),new T.MeshLambertMaterial({color:0xe0a06a}),1024),ele=new T.InstancedMesh(new T.SphereGeometry(.1,14,10),new T.MeshPhongMaterial({color:0xd9dee4,emissive:0x3a4046,shininess:80}),1024);
const plate=new T.Mesh(new T.BoxGeometry(1,1,.12),M(0xc9d2cf));nf.add(mod,rod,ele,plate);for(const m of[mod,rod,ele])m.frustumCulled=false;
/* phasor pass: sums the spherical wave of every element at every sample point */
const NP=[224,200],np=NP[0]*NP[1],posA=new Float32Array(np*4),pos3=new Float32Array(np*3),uvA=new Float32Array(np*2);
{let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<np;i++){const x=rnd()*28-14,y=rnd()*18-9,z=.5+rnd()*21.5;posA.set([x,y,z,1],i*4);pos3.set([x,y,z],i*3);uvA.set([(i%NP[0]+.5)/NP[0],((i/NP[0]|0)+.5)/NP[1]],i*2)}}
const posT=new T.DataTexture(posA,NP[0],NP[1],T.RGBAFormat,T.FloatType);posT.needsUpdate=true;
const RTo:T.RenderTargetOptions={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
const rtP=[0,1].map(()=>new T.WebGLRenderTarget(NP[0],NP[1],{...RTo,minFilter:T.NearestFilter,magFilter:T.NearestFilter})),rtS=[0,1].map(()=>new T.WebGLRenderTarget(384,320,RTo));
const phM=new T.ShaderMaterial({uniforms:{N:{value:32},tp:{value:0},s:{value:new T.Vector2()},m:{value:0},pt:{value:posT},O:{value:V(0,0,0)},P:{value:V(0,0,0)},Q:{value:V(0,0,0)}},vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`precision highp float;varying vec2 q;uniform float N,tp,m;uniform vec2 s;uniform sampler2D pt;uniform vec3 O,P,Q;float w(float x){return tp>.5?.3+.7*cos(3.14159*x/N):1.;}
 void main(){vec3 p=m<.5?texture2D(pt,q).xyz:O+P*q.x+Q*q.y;vec2 a=vec2(0.);for(int i=0;i<32;i++){float x=float(i);if(x>=N)break;x-=(N-1.)*.5;for(int j=0;j<32;j++){float y=float(j);if(y>=N)break;y-=(N-1.)*.5;vec3 d=p-vec3(x*.5,y*.5,0.);float r=max(length(d),.3);float f=6.283185*(fract(r)+fract(dot(s,vec2(x,y)*.5)));a+=w(x)*w(y)*sqrt(max(d.z,0.)/r)/r*vec2(cos(f),sin(f));}}gl_FragColor=vec4(a*.25,0.,1.);}`,depthTest:false,depthWrite:false});
const fs=new T.Scene(),fq=new T.Mesh(new T.PlaneGeometry(2,2),phM);fq.frustumCulled=false;fs.add(fq);const fc=new T.Camera();
const COL=`uniform float field;vec4 paint(float f){float a=abs(f);if(field>1.5){float p=f*f;return vec4(heat(p*.75),clamp(p*1.3,0.,1.));}vec3 c=field<.5?(f>0.?vec3(1.,.604,.235):vec3(.72,.22,.10)):(f>0.?vec3(.22,.784,.941):vec3(.12,.30,.78));return vec4(c,clamp(a*1.05,0.,1.));}
uniform float ph,front,half_;uniform sampler2D ta,tb;float fld(vec2 q,vec3 p){float d=length(vec3(max(abs(p.xy)-half_,0.),p.z));vec2 z=d<front?texture2D(tb,q).xy:texture2D(ta,q).xy;return z.x*cos(ph)+z.y*sin(ph);}`;
const nu={field:{value:0},ph:{value:0},front:{value:99},half_:{value:8}};
const ptM=new T.ShaderMaterial({uniforms:{...nu,ta:{value:null},tb:{value:null},sc:{value:1},orth:{value:0},cd:{value:V(0,1,0)},cc:{value:0},con:{value:1}},vertexShader:`${HEAT}${COL}attribute vec2 q;uniform float sc,orth,cc,con;uniform vec3 cd;varying vec4 c;void main(){float f=fld(q,position);c=paint(f);float k=smoothstep(.3,.95,abs(f));if(con>.5&&dot(cd,position)>cc)k=0.;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=k<=0.?vec4(9.,9.,9.,1.):projectionMatrix*m;gl_PointSize=sc*(.06+.2*k)/(orth>.5?1.:-m.z);c.a=.75*k;}`,fragmentShader:`varying vec4 c;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(c.rgb*(1.1-r*.7),c.a);}`,transparent:true,depthWrite:false});
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos3,3));pg.setAttribute('q',new T.BufferAttribute(uvA,2));const cloud=new T.Points(pg,ptM);cloud.frustumCulled=false;cloud.renderOrder=2;nf.add(cloud);
const cg=new T.BufferGeometry();cg.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));cg.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,1,0,0,1,1,1]),2));cg.setIndex([0,1,2,2,1,3]);
const cutM=new T.ShaderMaterial({uniforms:{...nu,ta:{value:null},tb:{value:null}},vertexShader:`varying vec2 q;varying vec3 p;void main(){q=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`${HEAT}${COL}varying vec2 q;varying vec3 p;void main(){vec4 c=paint(fld(q,p));gl_FragColor=vec4(mix(vec3(.03,.12,.14),c.rgb,c.a),.35+.6*c.a);}`,transparent:true,depthWrite:false,side:2});
const cutP=new T.Mesh(cg,cutM);cutP.frustumCulled=false;cutP.renderOrder=1;nf.add(cutP);
const NA=97,ag=new T.LatheGeometry([[0,0],[.045,0],[.045,.72],[.13,.72],[0,1]].map(p=>new T.Vector2(p[0],p[1])),8),arE=new T.InstancedMesh(ag,new T.MeshLambertMaterial({color:0xff9a3c,emissive:0x5a2c05}),NA),arH=new T.InstancedMesh(ag,new T.MeshLambertMaterial({color:0x38c8f0,emissive:0x0a3a4a}),NA);for(const a of[arE,arH]){a.frustumCulled=false;a.renderOrder=6;nf.add(a)}
let nb:UV=[0,0],old:UV=[0,0],frontT=-99,nearT=0,phs=0,arrPh:[number,number][][]=[[],[]],pend=0;const OM=2*PI/.5,mtx=new T.Matrix4(),qt=new T.Quaternion(),UP=V(0,1,0);
const compute=(rt:T.WebGLRenderTarget,b:UV,m:any)=>{const u=phM.uniforms;u.N.value=A.n;u.tp.value=+A.taper;u.s.value.set(-b[0],b[1]);u.m.value=m;R.setRenderTarget(rt);R.render(fs,fc);R.setRenderTarget(null)};
function planeGeo(){const d:Cut=val('cdir'),c=S.cutArr[d],u=phM.uniforms;const[O,P,Q]=d==='h'?[V(-15,c,0),V(30,0,0),V(0,0,23)]:d==='v'?[V(c,-9.5,0),V(0,0,23),V(0,19,0)]:[V(-15,-9.5,c),V(30,0,0),V(0,19,0)];
 u.O.value=O;u.P.value=P;u.Q.value=Q;const p=cg.attributes.position;[O,O.clone().add(P),O.clone().add(Q),O.clone().add(P).add(Q)].forEach((v,i)=>p.setXYZ(i,v.x,v.y,v.z));p.needsUpdate=true;ptM.uniforms.cd.value=d==='h'?V(0,1,0):d==='v'?V(1,0,0):V(0,0,1);ptM.uniforms.cc.value=c}
function fields(all:boolean){planeGeo();if(all){compute(rtP[0],old,0);compute(rtP[1],nb,0)}compute(rtS[0],old,1);compute(rtS[1],nb,1);
 ptM.uniforms.ta.value=rtP[0].texture;ptM.uniforms.tb.value=rtP[1].texture;cutM.uniforms.ta.value=rtS[0].texture;cutM.uniforms.tb.value=rtS[1].texture}
const nk=(b:UV)=>V(-b[0],b[1],Math.sqrt(Math.max(.05,1-b[0]*b[0]-b[1]*b[1])));
const phasorAt=(p:T.Vector3,b:UV)=>fieldAt(A,p.x,p.y,p.z,[-b[0],b[1]]);
function steerNear(b:UV,now?:boolean){old=nb;nb=b;frontT=now?-99:nearT;S.sw=nearT;const k=nk(nb);arrPh=[old,nb].map(q=>[...Array(NA)].map((_,i)=>phasorAt(k.clone().multiplyScalar(2+i/8),q)));fields(true);
 const N=A.n,c=new T.Color(),CM=new T.Color(0x0f5f6b);for(let i=0;i<N;i++)for(let j=0;j<N;j++){const n=i*N+j,x=(i-(N-1)/2)*.5,y=(j-(N-1)/2)*.5,f=(((-b[0]*x+b[1]*y)%1)+1)%1;c.set(0xf3cdb0).lerp(CM,1-Math.abs(2*f-1));mod.setColorAt(n,c)}mod.instanceColor!.needsUpdate=true}
function buildArr(){const N=A.n;for(const m of[mod,rod,ele])m.count=N*N;for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=(i-(N-1)/2)*.5,y=(j-(N-1)/2)*.5;mod.setMatrixAt(i*N+j,mtx.makeTranslation(x,y,-.95));rod.setMatrixAt(i*N+j,mtx.makeTranslation(x,y,0))}mod.instanceMatrix.needsUpdate=rod.instanceMatrix.needsUpdate=true;plate.scale.set(N*.5+.3,N*.5+.3,1);plate.position.z=-.22;nu.half_.value=N/4}
/* ---------- simulation ---------- */
type Track={p:T.Vector3;v:T.Vector3;m:number;trail:T.Vector3[]};type Pulse={q:number;t:number;R:number;b:UV;tr?:number};
let ds=[112,112],trks:(Track|null)[]=[null,null],hits:(T.Vector3|null)[][]=[[],[]],pl:T.Vector3[]=[],sT=0,tT=0,simT=0,strobe=0,sN=0,beam:UV=[0,0],pulse=null as Pulse|null,shown=false,trace=null as{a:Float64Array;s:number[]}|null,lastHit=-9;
/* a run ends before the jet is overhead, where a range of d km would sit below its height */
const nearest=()=>Math.max(8,1.15*val('alt'));
const RUNS=[[24,14],[-32,-10],[6,22],[-14,6]];
function jetAt(d:number){const[az,off]=RUNS[S.run%RUNS.length],a=az*D,f=V(Math.sin(a),0,-Math.cos(a)),n=V(Math.cos(a),0,Math.sin(a)),h=val('alt');const l=Math.sqrt(Math.max(1,d*d-h*h)),o=clamp(off*clamp(1-d/118,0,1),-.35*l,.35*l),g=Math.sqrt(l*l-o*o);return f.multiplyScalar(g).addScaledVector(n,o).setY(h)}
/* two jets: jet 2 keeps jet 1's bearing, moved `side` km across, at its own range and speed */
let gap0=0;const two=()=>val('tgt')!=='one',ids=()=>two()?[0,1]:[0],F=()=>two()?+val('fol'):0,spdOf=(i:number)=>val('spd')+(i?val('dv'):0);
function posAt(i:number,d:number){const p=jetAt(d);if(!i)return p;const q=jetAt(ds[0]);p.applyAxisAngle(UP,Math.atan2(p.x,-p.z)-Math.atan2(q.x,-q.z));return p.applyAxisAngle(UP,Math.sign(RUNS[S.run%RUNS.length][0])*Math.min(.7,val('side')/Math.max(1,d)))}
const pos=(i:number)=>posAt(i,ds[i]);
const drop0=()=>{trks=[null,null];hits=[[],[]]};
function reset(){ds=[112,112+gap0];drop0();pl=[];sT=tT=simT=0;pulse=null;strobe=0;S.cutAir=null;endPulse()}
function endPulse(){pulse=null;shells.forEach(s=>s.visible=false);echoes.forEach(s=>s.visible=false)}
const horizon=()=>horizonKm(RADAR.heightM,val('alt')*1000);
const seen=(i=F())=>ds[i]<horizon();
const jsnr=(b:UV,n:number,i=F())=>{if(!seen(i))return 0;const[u,v,w]=toUV(pos(i));if(w<=0)return 0;return snr(A,A.gain*pattern(A,u,v,b),val('rcs'),n,ds[i]*1000)};
const vr=(i=F())=>spdOf(i)*(jetAt(ds[i]).length()-jetAt(ds[i]-.1).length())/.1;
/* what tells the two jets apart now, and the groups the radar can see: one merged echo or two */
const apart=()=>{const a=uv2(pos(0)),b=uv2(pos(1));return separatedBy(ds[1]-ds[0],dopplerHz(vr(1))-dopplerHz(vr(0)),Math.hypot(a[0]-b[0],a[1]-b[1]),A.beamU,trks[0]?64:16)};
const groups=():number[][]=>!two()?[[0]]:apart().length?[[0],[1]]:[[0,1]];
const mid=(g:number[])=>g.reduce((s,i)=>s.addScaledVector(pos(i),1/g.length),V(0,0,0));
const echoList=(b:UV,n:number):Echo[]=>ids().map(i=>({w:jsnr(b,n,i)*noiseW()/n,hz:dopplerHz(vr(i)),km:ds[i]}));
const gs=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*PI*Math.random());
function meas(s:number,p:T.Vector3){const r=p.length(),sa=A.beamU/1.6/Math.sqrt(2*s),[u,v]=toUV(p);return fromUV([u+gs()*sa,v+gs()*sa]).multiplyScalar(r+gs()*.15/Math.sqrt(2*s))}
function look(b:UV,n:number,g:number[]){const s=g.reduce((t,i)=>t+jsnr(b,n,i),0);if(Math.random()>=detectChance(s)||s<1)return null;const z=meas(Math.max(s,THR),mid(g));pl.push(z);if(pl.length>60)pl.shift();lastHit=simT;return z}
function near(p:T.Vector3){const[u,v]=toUV(p);let m=9,k=cells[0];for(const c of cells){const q=(c[0]-u)**2+(c[1]-v)**2;if(q<m){m=q;k=c}}return k}
const jb=():UV=>uv2(pos(F()));
const manB=()=>uv2(dirAE(val('az'),val('el')));
function step(dt:number){simT+=dt;for(const i of ids())ds[i]-=spdOf(i)*dt/1000;if(ids().some(i=>ds[i]<nearest())){S.run++;reset();return}
 const man=val('mode')==='man',gr=groups();if(gr.length<2){trks[1]=null;hits[1]=[]}sT+=dt;const T1=man?.25:frameS;let q=0;
 while(sT>=T1&&q++<20){sT-=T1;gr.forEach((g,k)=>{if(trks[k]&&!man)return;const z=look(man?manB():near(mid(g)),16,g);hits[k].push(z);if(hits[k].length>3)hits[k].shift();
  if(z&&!shown&&!man){shown=true;fire()}
  const h=hits[k].filter(x=>x!==null);if(!trks[k]&&h.length>1)trks[k]={p:h[h.length-1]!.clone(),v:V(0,0,0),m:0,trail:[]}})}
 tT+=dt;const looks=Math.floor(tT);tT-=looks;
 gr.forEach((g,k)=>{const t=trks[k];if(!t)return;t.p.addScaledVector(t.v,dt);
  for(let j=0;j<looks;j++){const z=look(man?manB():uv2(t.p),64,g);if(z){const e=z.clone().sub(t.p);t.p.addScaledVector(e,.4);t.v.addScaledVector(e,.1);t.m=0;t.trail.push(t.p.clone());if(t.trail.length>60)t.trail.shift()}else if(++t.m>4){trks[k]=null;hits[k]=[];break}}})}
function fire(){pulse={q:0,t:0,R:ds[F()],b:val('mode')==='man'?manB():jb()};beam=pulse.b}
/* receiver trace: matched filter output, every echo in this beam plus noise */
function mkTrace(b:UV,n:number){const s=ids().map(i=>jsnr(b,n,i));trace={a:rangeProfile(s.map((q,i)=>({s:q,km:ds[i]})),800,RMAX),s}}
/* ---------- 2D scopes ---------- */
function cv(id:string):[CanvasRenderingContext2D,number,number]{const c=$(id),r=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const g=c.getContext('2d')!;g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);g.font='13px IBM Plex Sans,system-ui,sans-serif';return[g,w,h]}
function scopeA(){const[g,w,h]=cv('asc'),L=30,tall=h>=120,B=h-(tall?34:20),y=(d:number)=>B-(clamp(d,-8,50)+8)/58*(B-22),x=(r:number)=>L+r/RMAX*(w-L-8);g.fillStyle='#a9c6c6';g.strokeStyle='#24505a';g.lineWidth=1;
 for(const d of[0,20,40]){g.beginPath();g.moveTo(L,y(d));g.lineTo(w-8,y(d));g.stroke();g.fillText(String(d),4,y(d)+4)}
 /* range, and the echo's round-trip time: a second row where there is height, the same row where there is only width, km alone on a phone */
 for(let r=0;r<=RMAX;r+=30){const km=r+(r===RMAX||w<330?'':' km'),us=Math.round(r*2e9/LIGHT)+(r===RMAX?'':' \u00b5s'),one=!tall&&w>=480&&r<RMAX?km+' \u00b7 '+us:km,q=Math.min(x(r),w-4-g.measureText(one).width);g.fillText(one,q,tall?h-19:h-5);if(tall){g.fillStyle='#7fa3a6';g.fillText(us,q,h-4);g.fillStyle='#a9c6c6'}}
 const upto=pulse?Math.min(RMAX,LIGHT*pulse.t/2000):RMAX;if(trace){g.strokeStyle='#ffd968';g.lineWidth=1.5;g.beginPath();const n=800;for(let i=0;i<n;i++){const r=(i+.5)/n*RMAX;if(r>upto)break;const q=y(db(trace.a[i]+1e-3));i?g.lineTo(x(r),q):g.moveTo(x(r),q)}g.stroke()}
 g.strokeStyle='#ff6b6b';g.setLineDash([6,4]);g.beginPath();g.moveTo(L,y(db(THR)));g.lineTo(w-8,y(db(THR)));g.stroke();g.setLineDash([]);g.fillStyle='#ff9c9c';g.fillText('Detection threshold, '+db(THR).toFixed(1)+' dB',L+6,y(db(THR))-6);
 if(pulse){g.strokeStyle='#eef6f4';g.beginPath();g.moveTo(x(upto),20);g.lineTo(x(upto),B);g.stroke()}
 else if(trace)trace.s.forEach((q,i)=>{const near=two()&&Math.abs(ds[1]-ds[0])<RANGE_BOX_KM;if(q<=THR||ds[i]>RMAX||near&&i&&trace!.s[0]>THR)return;g.fillStyle='#eef6f4';const t=near&&trace!.s[1]>THR?'Jets 1 and 2 overlap':(two()?'Jet '+(i+1)+', ':'Echo ')+db(q).toFixed(0)+' dB',X=x(ds[i]),left=two()&&!near?ds[i]<ds[1-i]:X>w-150;g.textAlign=left?'right':'left';g.fillText(t,X+(left?-10:10),Math.max(32,y(db(q))+5));g.textAlign='left'})
 levels(g,w,L)}
/* signal and noise at the receiver input, per pulse, then what adding the pulses gives */
function levels(g:CanvasRenderingContext2D,w:number,L:number){const n=trks[0]?64:16,q=jsnr(jb(),n),N=db(noiseW())+30,f=(v:number)=>v.toFixed(0).replace('-','\u2212'),has=q>1e-3,S=has?f(db(q*noiseW()/n)+30):'',R=has?f(db(q))+' dB':'';
 const long=has?`Beam on jet${two()?' '+(F()+1):''}: signal ${S} dBm  \u00b7  noise ${f(N)} dBm  \u00b7  S/N ${R} after ${n} pulses (+${db(n).toFixed(0)} dB)`:`No echo from the jet  \u00b7  noise ${f(N)} dBm`,short=has?`Signal ${S} \u00b7 noise ${f(N)} dBm \u00b7 S/N ${R}`:`No echo \u00b7 noise ${f(N)} dBm`;
 g.fillStyle='#eef6f4';const mid=short+(has?`, ${n} pulses`:''),fit=(t:string)=>g.measureText(t).width<=w-L-4;g.fillText(fit(long)?long:fit(mid)?mid:short,L,13,w-L-4)}
/* live FFT of the receiver samples at the jet's range, with the beam on the jet (or where you steer it) */
let spec=null as Float64Array|null,rdm=null as Float64Array[]|null,fmode='dop';const mapC=document.createElement('canvas');
function scopeF(){if(!$('spc').clientWidth)return;const[g,w,H]=cv('spc'),man=val('mode')==='man',n=trks[0]?64:16,b=man?manB():jb(),me=F(),el=echoList(b,n),dbm=(x:number)=>db(x)+30,f=(v:number)=>v.toFixed(0).replace('-','\u2212'),sh=fmode==='sh',map=fmode==='map',dop=fmode==='dop'||map;
 const span=sh?FAST_RATE:dop?1/RADAR.priS:PULSE_FS,L=40,tall=H>=120,off=tall&&!map?H*.3:0,h=H-off,B=h-20,x=(hz:number)=>L+(hz/span+.5)*(w-L-8),pad=!(w>=370||w<330&&w>=260);g.lineWidth=1;
 const axis=()=>{for(const k of[-.5,-.25,0,.25,.5]){if(w<330&&Math.abs(k)===.25)continue;const v=k*span/(dop?1:1e3),t=k===0?(tall?'10 GHz':w<260?'Sent':'Sent, 10 GHz'):(k>0?'+':'\u2212')+Math.abs(v)+(k===.5&&!pad?(dop?' Hz':' kHz'):''),m=g.measureText(t).width;g.fillStyle='#a9c6c6';g.fillText(t,clamp(x(k*span)-m/2,L,w-4-m),h-5)}};
 const arrow=(X:number,Y:number)=>{g.fillStyle='#eef6f4';g.beginPath();g.moveTo(X,Y-3);g.lineTo(X-5,Y-11);g.lineTo(X+5,Y-11);g.fill()};
 if(map){if(S.play||!rdm)rdm=rangeDopplerMap(el,RMAX,n);const W=rdm[0].length,H=rdm.length;mapC.width=W;mapC.height=H;const c=mapC.getContext('2d')!,im=c.createImageData(W,H),N0=noiseW()/n,stops=[[11,46,54],[46,104,84],[255,217,104],[255,250,230]];
  rdm.forEach((r,j)=>r.forEach((p,i)=>{const q=clamp(db(p/N0+1e-3)/30,0,1)*3,k=Math.min(2,Math.floor(q)),o=((H-1-j)*W+i)*4;for(let m=0;m<3;m++)im.data[o+m]=stops[k][m]+(stops[k+1][m]-stops[k][m])*(q-k);im.data[o+3]=255}));
  c.putImageData(im,0,0);g.imageSmoothingEnabled=false;const T0=20,Y=(km:number)=>B-km/RMAX*(B-T0);g.drawImage(mapC,L,T0,w-L-8,B-T0);
  g.fillStyle='#a9c6c6';for(const r of tall?[0,30,60,90,120]:[0,60,120])g.fillText(String(r),8,Y(r)+(r?r===RMAX?9:4:0));axis();
  el.forEach((e,i)=>{if(e.w*n/noiseW()<2||e.km>RMAX)return;const X=x(foldHz(e.hz)),q=Y(e.km),right=X>w-60;g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(X,q,8,0,2*PI);g.stroke();g.fillStyle='#fff';g.textAlign=(i===1)!==right?'left':'right';g.fillText(two()?'Jet '+(i+1):'Jet',X+(g.textAlign==='left'?12:-12),q+4);g.textAlign='left'});
  const t='Range (km, up) against Doppler (across)';g.fillStyle='#eef6f4';g.fillText(t,L,13,w-L-4);return}
 const sig=el[me].w,q=sig*n/noiseW(),N=dbm(noiseW()/(dop||sh?n:1)),has=q>1e-3,sn=dbm(sig)-N,y=(d:number)=>B-(clamp(d,-155,-65)+155)/90*(B-22);
 if(off){const tx=sentSpectrum(sh?'shift':dop?'doppler':'pulse',A.txW,n),top=dbm(A.txW),b0=off-7,Y=(d:number)=>b0-clamp((d-top+45)/48,0,1)*(b0-3);g.fillStyle='#0e3a42';g.fillRect(L,2,w-L-8,b0-2);
  g.strokeStyle='#7ee2c8';g.lineWidth=1.5;g.beginPath();tx.forEach((p,i)=>{const X=L+i/tx.length*(w-L-8),q=Y(dbm(p+1e-20));i?g.lineTo(X,q):g.moveTo(X,q)});g.stroke();
  g.fillStyle='#7ee2c8';g.fillText('Sent',L+6,16);g.fillText('+'+f(top)+' dBm',L+6,31);g.fillText('10 GHz',Math.min(x(0)+(dop?16:sh?8:30),w-60),16);g.translate(0,off)}
 if(S.play||!spec)spec=sh?shiftSpectrum(el,ds[me],n):dop?dopplerSpectrum(el,ds[me],n):pulseSpectrum(el,ds[me],n);
 g.strokeStyle='#24505a';for(const d of tall?[-140,-120,-100,-80]:[-140,-100]){g.beginPath();g.moveTo(L,y(d));g.lineTo(w-8,y(d));g.stroke();g.fillStyle='#a9c6c6';g.fillText(f(d),4,y(d)+4)}axis();
 if(tall){g.setLineDash([2,4])}g.strokeStyle='#7ee2c8';g.lineWidth=tall?1:2;g.beginPath();g.moveTo(x(0),tall?-6:20);g.lineTo(x(0),B);g.stroke();g.setLineDash([]);
 g.strokeStyle='#ffd968';g.lineWidth=1.5;g.beginPath();spec.forEach((p,i)=>{const X=L+i/spec!.length*(w-L-8),Y=y(dbm(p));i?g.lineTo(X,Y):g.moveTo(X,Y)});g.stroke();
 g.strokeStyle='#9fe0b4';g.setLineDash([6,4]);g.beginPath();g.moveTo(L,y(N));g.lineTo(w-8,y(N));g.stroke();g.setLineDash([]);
 /* the echoes that share this range box */
 const inb=el.map((e,i)=>({i,hz:e.hz,w:e.w*boxShare(e.km-ds[me]),X:x(dop?foldHz(e.hz):e.hz)})).filter(e=>dbm(e.w)-N>3),sorted=[...inb].sort((a,b)=>a.X-b.X);
 const tight=sh&&inb.length>1&&sorted[1].X-sorted[0].X<12;for(const e of inb){const Y=y(dbm(e.w));arrow(e.X,Y);if(tight){if(e===sorted[1]){const t=tall?'Jets 1, 2':'1, 2';g.fillText(t,Math.min(e.X+10,w-6-g.measureText(t).width),Math.max(tall?48:36,Y-3))}continue}if(!tall&&inb.length<2)continue;const pair=inb.length>1,k=(e.hz/1e3).toFixed(1)+' kHz',t=pair?`Jet ${e.i+1}, ${k}`:sh?'Echo':dop?k+' shift, folded':'Echo, +'+k,m=g.measureText(t).width,left=pair?sorted[0]===e:e.X+10+m>w-6;g.fillStyle='#eef6f4';g.fillText(tall?t:String(e.i+1),left?Math.max(L,e.X-10-(tall?m:8)):Math.min(e.X+10,w-6-(tall?m:8)),Math.max(30,Y-3-(pair&&sorted[1]===e&&tall?12:0)))}
 if(sh&&inb.length){const X=sorted[0].X,x0=x(0),Y=tall?36:28;g.strokeStyle=g.fillStyle='#ffd968';g.lineWidth=1.5;g.beginPath();g.moveTo(x0+3,Y);g.lineTo(X,Y);g.stroke();g.beginPath();g.moveTo(X,Y);g.lineTo(X-7,Y-4);g.lineTo(X-7,Y+4);g.fill();const t='+'+(sorted[0].hz/1e3).toFixed(1)+' kHz';g.textAlign='right';g.fillText(t,x0-6,Y+5);g.textAlign='left'}
 const box=two()?`Box at ${ds[me].toFixed(0)} km \u00b7 `:'',t0=has?`${off?'Received':'Signal'} ${f(dbm(sig))} \u00b7 noise ${f(N)} dBm \u00b7 S/N ${f(sn)} dB`:`No echo \u00b7 noise ${f(N)} dBm`,t=g.measureText(box+t0).width<=w-L-4?box+t0:t0;g.fillStyle='#eef6f4';g.fillText(t,L,13,w-L-4)}
function scopeP(){const[g,w,h]=cv('ppi'),k=Math.min(h-10,(w-10)/1.75),cx=w/2,cy=h-5,P=(p:any)=>[cx+p.x/RMAX*k,cy+p.z/RMAX*k],a0=-PI/2-60*D,a1=-PI/2+60*D;g.fillStyle='#0e3a42';g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,k,a0,a1);g.fill();
 const az=Math.atan2(fromUV(beam).x,-fromUV(beam).z),bw=Math.max(.02,A.beamU/2);g.fillStyle='#b77dffaa';g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,k,-PI/2+az-bw,-PI/2+az+bw);g.fill();
 g.strokeStyle='#3c747c';for(const r of[.25,.5,.75,1]){g.beginPath();g.arc(cx,cy,k*r,a0,a1);g.stroke()}
 g.fillStyle='#ffd968';for(const p of pl){const[x,y]=P(p);g.fillRect(x-1.5,y-1.5,3,3)}
 trks.forEach((t,i)=>{if(!t)return;g.strokeStyle='#8ff0d0';g.lineWidth=2;const[x,y]=P(t.p);g.strokeRect(x-7,y-7,14,14);const q=P(t.p.clone().addScaledVector(t.v,40));g.beginPath();g.moveTo(x,y);g.lineTo(q[0],q[1]);g.stroke();if(two()){g.fillStyle='#8ff0d0';g.fillText(groups().length<2?'1+2':String(i+1),x+(i?-20:11),y+(i?-6:14))}})}
/* ---------- labels ---------- */
const tags:Record<string,HTMLElement>={};function tag(id:string,txt:string,p:T.Vector3,c:T.Camera,col?:string){let e=tags[id];if(!e){e=tags[id]=document.createElement('div');e.className='tag';view.append(e)}const v=p.clone().project(c),w=view.clientWidth,h=view.clientHeight;e.hidden=v.z>1||Math.abs(v.x)>.98||Math.abs(v.y)>.98;if(e.textContent!==txt)e.textContent=txt;e.style.color=col||'#fff';e.style.transform=`translate(${(v.x+1)/2*w}px,${(1-v.y)/2*h}px) translate(-50%,-50%)`}
const noTags=()=>{for(const k in tags)tags[k].hidden=true};
/* ---------- text ---------- */
const pw=(x:number)=>x>=1e3?(x/1e3).toFixed(1)+' kW':x.toFixed(0)+' W';
function text(){const s=jsnr(jb(),16),me=F(),d=ds[me],trk=trks[me]||trks[0],g=A.gain*(toUV(pos(me))[2]),pr=echoW(A,g,val('rcs'),d*1e3);
 const p0=pos(me);
 const n=[['Peak transmit power',pw(A.txW)],['Antenna gain',db(A.gain).toFixed(1)+' dBi'],['Beamwidth',(A.beamU/D).toFixed(1)+'°'],['Half-chance detection range',(R50/1e3).toFixed(0)+' km'],['Echo power back',seen()?(db(pr)+30).toFixed(0)+' dBm':'none'],['Receiver noise',(db(noiseW())+30).toFixed(0)+' dBm'],['Signal over noise',s>1e-3?db(s).toFixed(1)+' dB':'none'],['Chance per look',(seen()?100*detectChance(s):0).toFixed(s>1e-3&&detectChance(s)<.01?2:0)+' %'],['Doppler shift',(dopplerHz(vr())/1000).toFixed(1)+' kHz'],['Full search takes',frameS.toFixed(1)+' s']];
 $('nums').innerHTML=n.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
 $('oR').textContent=ds[0].toFixed(0)+' km';$('dist').value=ds[0];$('oG').textContent=(Math.round((ds[1]-ds[0])*10)/10+0).toFixed(1).replace(/^-(?=0\.0$)/,'').replace('-','\u2212')+' km';$('gap').value=ds[1]-ds[0];$('oS').textContent=val('side').toFixed(1)+' km';$('oX').textContent=String(val('dv')).replace('-','\u2212')+' m/s';$('oH').textContent=val('alt').toFixed(1)+' km';$('oV').textContent=val('spd')+' m/s';$('oP').textContent=val('pw')+' W';$('oA').textContent=val('az')+'°';$('oE').textContent=val('el')+'°';
 let a,b,c;
 if(S.view==='arr'){const E=faceFieldVm(val('pw'));const e=fromUV(nb);a='Beam steered '+Math.round(Math.acos(clamp(nk(nb).z,-1,1))/D)+'° off the face, no moving parts';b='Every module sends the same 10 GHz wave with its own delay. Crests line up in one direction only. At the face: about '+(E/1e3).toFixed(1)+' kV/m and '+(E/377).toFixed(0)+' A/m peak.';c='Slowed 5 billion times: one real cycle lasts 0.1 billionth of a second. Electron swing is exaggerated.'}
 else if(pulse){const t=pulse.t*1e6,R1=d*1e3/LIGHT*1e6;a=t<R1?'Pulse outbound at '+(t*.2998).toFixed(0)+' km':t<2*R1?'Echo on its way back':jsnr(pulse.b,16)>THR?'Echo received':'Echo lost in the noise';b=t<R1?'A 6 km long burst, packed into a '+(A.beamU/D).toFixed(1)+'° beam.':t<2*R1?'The jet scatters a tiny part in all directions. The radar catches a sliver of that sphere.':'Round trip '+(2*R1).toFixed(0)+' µs, so range is '+d.toFixed(1)+' km.';c=t.toFixed(0)+' µs since transmit. Time slowed '+Math.round(7/(2*R1*1.12e-6)).toLocaleString('en')+' times; the jet moves about '+(spdOf(me)*2*R1/1e6*100).toFixed(0)+' cm.'}
 else{const m=val('mode')==='man';a=!seen()?'Jet is below the radar horizon':trk?'Tracking at '+trk.p.length().toFixed(1)+' km':hits[me].some(Boolean)?'First detection, confirming':m?'Holding your beam':'Searching';b=!seen()?'Earth’s curve hides it until about '+horizon().toFixed(0)+' km.':trk?'Estimated speed '+(trk.v.length()*1000).toFixed(0)+' m/s. '+(m?'Keep the beam on it to hold the track.':'The beam looks at the jet once a second and searches in between.'):m?'Aim at the jet: azimuth '+(Math.atan2(p0.x,-p0.z)/D).toFixed(0)+'°, elevation '+(Math.asin(p0.y/p0.length())/D).toFixed(0)+'°.':'The beam jumps through '+cells.length+' positions, 16 thousandths of a second on each.';if(two()&&seen()){const ap=apart(),nt=trks.filter(Boolean).length;if(!ap.length){a=trks[0]?'Two jets, tracked as one':'Two jets, one echo';b=`Closer than ${RANGE_BOX_KM.toFixed(0)} km in range, one beam width and one Doppler step, so the radar cannot split them.`}else{if(nt)a=nt>1?'Tracking 2 jets':'Tracking 1 of 2 jets';b='Told apart by '+ap.join(' and ')+'.'}}c=(S.play?'':'Paused. ')+(m?'':'Beam shown as a strobe: it really moves 62 times a second. ')+'Clock '+val('rate')+'×.'}
 $('st').textContent=a;$('st2').textContent=b;$('clk').textContent=c;$('play').textContent=S.play?'Pause':'Play'}
function cutUI(){const ar=S.view==='arr',c=$('cut'),d=val('cdir');root.querySelectorAll<HTMLElement>('.arrc').forEach(e=>e.hidden=!ar);root.querySelectorAll<HTMLElement>('.man').forEach(e=>e.hidden=val('mode')!=='man');
 const r=!ar?[-60,60,.5]:d==='h'?[-9,9,.1]:d==='v'?[-13,13,.1]:[.5,22,.1];[c.min,c.max,c.step]=r;const v=ar?S.cutArr[d as Cut]:S.cutAir??Math.atan2(pos(F()).x,-pos(F()).z)/D;c.value=v;
 $('cutL').textContent=!ar?'Cut azimuth':d==='f'?'Distance from face':'Cut position';$('oC').textContent=ar?(v*3).toFixed(1)+' cm':v.toFixed(0)+'°'+(S.cutAir==null?', on the jet':'');
 const dot=(c:string,t:string)=>`<i class="k" style="background:${c}"></i>${t} `;const f=val('field');$('key').innerHTML=!ar?'Cut colour is transmitted power per square metre: dark violet is about a microwatt, pale violet about 30 milliwatts. Violet surface: where this jet has a 50% chance per look. Yellow line: that limit across the whole scan.':[dot('#ff9a3c','field up')+dot('#b8381a','field down'),dot('#38c8f0','field one way across')+dot('#1f4dc7','the other way'),'Dark violet is weak, pale violet is strong. Power peaks twice per cycle.'][f]+'<br>'+dot('#ff9a3c','E arrows')+dot('#38c8f0','H arrows')+dot('#d9dee4','electrons')+'<br>Module colour is its phase setting.'}
function bnd(){const p=[],h=val('alt');for(let a=-60;a<=60;a+=2){const d=dirAE(a,3),c=toUV(d)[2];const r=Math.min(RMAX,R50/1e3*Math.sqrt(Math.max(0,c)),horizon());p.push(dirAE(a,0).multiplyScalar(r).setY(.1))}bound.geometry.setFromPoints(p)}
function refresh(){arr();U.N.value=A.n;U.tp.value=+A.taper;lobeM.uniforms.rad.value=R50/1e3;sliceM.uniforms.eirp.value=A.txW*A.gain;bnd();strobe=0;cutUI()}
/* ---------- frame ---------- */
function frame(dt:number){const w=view.clientWidth,h=view.clientHeight,sz=R.getSize(new T.Vector2());if(sz.x!==w||sz.y!==h)R.setSize(w,h,false);
 const man=val('mode')==='man';
 if(S.view==='air'){
  if(pulse){if(S.play)pulse.q+=dt/7;pulse.t=pulse.q*2*Math.max(...ids().map(i=>ds[i]))*1e3/LIGHT*1.12;if(!pulse.tr){mkTrace(pulse.b,16);pulse.tr=1}
   const c=LIGHT*pulse.t/1e3;shells.forEach((s,i)=>{const r=c-i*2;s.visible=r>.3&&r<RMAX+20;s.material.uniforms.rad.value=Math.max(r,.1)});
   echoes.forEach((s,k)=>{const j=k>>1,i=k%2,on=j<ids().length&&seen(j)&&jsnr(pulse!.b,16,j)>jsnr(pulse!.b,16)/100,r=c-ds[j]-i*6;s.visible=on&&r>.2;if(!on)return;s.position.copy(pos(j));s.scale.setScalar(Math.max(r,.1));s.material.uniforms.op.value=clamp(1.1-r/(ds[j]*1.4),.25,1)*(i?.5:1)});
   if(pulse.q>=1)endPulse()}
  else if(S.play){step(dt*val('rate'));strobe-=dt;if(strobe<=0&&!pulse){strobe=.14;sN++;const tr=trks.filter(x=>x!==null),t=tr.length&&!man&&sN%3===0;beam=man?manB():t?uv2(tr[(sN/3|0)%tr.length].p):cells[sN%cells.length];if(!tr.length&&!man&&simT-lastHit<.8*val('rate')&&lastHit>0&&sN%2)beam=jb();mkTrace(beam,t?64:16)}}
  else if(man&&!pulse)beam=manB();
  U.b.value.set(beam[0],beam[1]);lobeM.uniforms.op.value=pulse?.28:1;
  const ps=[pos(0),pos(1)],p=ps[F()],sep=two()?ps[0].distanceTo(ps[1]):99,one=groups().length<2;
  jets.forEach((o,i)=>{o.visible=drops[i].visible=i<ids().length&&ds[i]<140;const a=ps[i],q=posAt(i,ds[i]-1);o.scale.setScalar(1.25*clamp(sep/5.5,.45,1));o.position.copy(a);o.lookAt(a.clone().multiplyScalar(2).sub(q));drops[i].geometry.setFromPoints([a,a.clone().setY(0)])});
  slice.visible=val('cutOn');slice.rotation.y=PI/2-(S.cutAir??Math.atan2(p.x,-p.z)/D)*D;
  plots.count=pl.length;pl.forEach((z,i)=>plots.setMatrixAt(i,mtx.makeTranslation(z.x,z.y,z.z)));plots.instanceMatrix.needsUpdate=true;
  const c=cam();boxes.forEach((o,i)=>{const t=trks[i];o.visible=!!t;if(t){o.position.copy(t.p);o.quaternion.copy(c.quaternion);o.rotateZ(PI/4)}});
  R.render(air,c);noTags();const up=V(0,S.cam==='t'?0:6,S.cam==='t'?-6:0);
  ids().forEach(i=>{if(!jets[i].visible)return;const t=trks[one?0:i],nm=two()?'Jet '+(i+1):'Jet';if(two()&&one){if(!i)tag('j0',t?'Two jets, tracked as one':'Two jets',ps[0].clone().add(up),c,t?'#8ff0d0':'#fff')}else tag('j'+i,t?nm+', tracked':nm,ps[i].clone().addScaledVector(up,i&&sep<14?-1.1:1),c,t?'#8ff0d0':'#fff')});tag('r','AESA radar',V(0,S.cam==='t'?0:-2.5,5),c);for(const r of[30,60,90,120])tag('k'+r,r+' km',dirAE(-60,0).multiplyScalar(r).setY(0),c,'#d9e8e6');
 }else{
  if(S.play){nearT+=dt;phs+=OM*dt}
  if(pend&&(pend-=dt)<=0){pend=0;steerNear(man?manB():jb())}
  if(!man&&!pend&&nearT-S.sw>14){const t=Math.hypot(nb[0]-jb()[0],nb[1]-jb()[1])<.02;steerNear(t?[-nb[0]*1.2,.15]:jb())}
  const fr=(nearT-frontT)*2;nu.front.value=fr;nu.ph.value=phs%(2*PI);nu.field.value=val('field');
  const N=A.n,sm=(b:UV,x:number,y:number)=>.17*Math.cos(2*PI*(-b[0]*x+b[1]*y)-phs);for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=(i-(N-1)/2)*.5,y=(j-(N-1)/2)*.5;ele.setMatrixAt(i*N+j,mtx.makeTranslation(x,y+sm(nb,x,y),.06))}ele.instanceMatrix.needsUpdate=true;
  const on=val('vec'),k=nk(nb),e=V(0,1,0).addScaledVector(k,-k.y).normalize(),m=k.clone().cross(e);arE.visible=arH.visible=on;
  if(on)for(let i=0;i<NA;i++){const p=k.clone().multiplyScalar(2+i/8),z=arrPh[p.z<fr?1:0][i],f=z[0]*Math.cos(phs)+z[1]*Math.sin(phs);for(const[a,d]of[[arE,e],[arH,m]]as[T.InstancedMesh,T.Vector3][]){const l=clamp(f*1.9,-3,3);qt.setFromUnitVectors(UP,d.clone().multiplyScalar(l<0?-1:1));a.setMatrixAt(i,mtx.compose(p,qt,V(.55,Math.max(.01,Math.abs(l)),.55)))}}arE.instanceMatrix.needsUpdate=arH.instanceMatrix.needsUpdate=true;
  cutP.visible=val('cutOn');const u=ptM.uniforms;u.con.value=+val('cutOn');const c=cam();u.orth.value=+(S.cam!=='p');const px=h*R.getPixelRatio();u.sc.value=S.cam==='p'?px/(2*Math.tan(20*D)):px/(oc.top*2);
  R.render(nf,c);noTags();const hf=N/4;tag('m','Transmit/receive modules',V(0,-hf-1,-.5),c);if(on){tag('E','E',k.clone().multiplyScalar(14.8).addScaledVector(e,1.6),c,'#ff9a3c');tag('H','H',k.clone().multiplyScalar(14.8).addScaledVector(m,1.6),c,'#38c8f0')}tag('d',(23*3)+' cm from the face',V(0,-9.3,23),c,'#cfe3e1')}
}
/* ---------- controls ---------- */
function pane(t:string){S.pane=t;root.querySelectorAll<HTMLElement>('section').forEach(e=>e.classList.toggle('on',e.id===t));press('#pt button',b=>b.dataset.t===t)}
const press=(sel:string,f:(b:HTMLElement)=>boolean)=>root.querySelectorAll<HTMLElement>(sel).forEach(b=>b.setAttribute('aria-pressed',String(f(b))));
root.querySelectorAll<HTMLElement>('#pt button').forEach(b=>b.onclick=()=>pane(b.dataset.t!));pane('jet-s');
function setView(v:View){S.view=v;press('#tabs button',b=>(b.id==='tAir')===(v==='air'));if(v==='arr'){endPulse();steerNear(val('mode')==='man'?manB():jb(),true)}cutUI();text()}
$('tAir').onclick=()=>setView('air');$('tArr').onclick=()=>setView('arr');
function setCam(c:any){S.cam=c;const r=rig[S.view],h=HOME[S.view];r.t.copy(h.t);r.d=h.d;press('#cams button',b=>b.dataset.c===c)}
root.querySelectorAll<HTMLElement>('#cams button').forEach(b=>b.onclick=()=>setCam(b.dataset.c));
$('play').onclick=()=>{S.play=!S.play;text()};$('again').onclick=()=>{S.run++;reset();refresh();text()};
$('pulse').onclick=()=>{if(S.view!=='air')setView('air');S.play=true;endPulse();fire();text()};
$('dist').oninput=(e:any)=>{spec=rdm=null;endPulse();const d=Math.max(+e.target.value,nearest()+.5);ds=[d,d+ds[1]-ds[0]];drop0();pl=[];text();cutUI()};
/* second jet: scenarios set the three gaps; moving a gap makes the scenario your own */
const SCN:Record<string,{gap:number;side:number;dv:number;d:number}>={range:{gap:15,side:0,dv:0,d:60},speed:{gap:0,side:.8,dv:5,d:60},dir:{gap:0,side:10,dv:0,d:60},form:{gap:.3,side:2,dv:0,d:45}};
const fresh=()=>{spec=rdm=null;endPulse();drop0();pl=[];text();cutUI()};
$('tgt').oninput=()=>{const k=SCN[val('tgt')];if(k){gap0=k.gap;$('side').value=k.side;$('dv').value=k.dv;ds=[k.d,k.d+k.gap]}else if(two())ds[1]=ds[0]+gap0;if(!two())$('fol').value='0';root.querySelectorAll<HTMLElement>('.two').forEach(e=>e.hidden=!two());$('pt').classList.toggle('six',two());fresh()};
$('gap').oninput=(e:any)=>{gap0=+e.target.value;ds[1]=ds[0]+gap0;$('tgt').value='own';fresh()};
for(const i of['side','dv'])$(i).oninput=()=>{$('tgt').value='own';fresh()};
$('cut').oninput=(e:any)=>{const v=+e.target.value;if(S.view==='air')S.cutAir=v;else{S.cutArr[val('cdir') as Cut]=v;fields(false)}cutUI()};
for(const i of IDS)$(i).addEventListener('input',()=>{spec=rdm=null;if(i==='n'||i==='tap'||i==='pw'||i==='rcs'||i==='alt'||i==='mode'){refresh();if(i==='n'||i==='tap'){buildArr();if(S.view==='arr')steerNear(nb,true)}}
 if(i==='alt'&&ds[0]<nearest()+.5)ds=[nearest()+.5,nearest()+.5+ds[1]-ds[0]];
 if(i==='mode'){drop0();if(val('mode')==='man'){const p=dirAE(0,0);const q=pos(F());$('az').value=Math.round(Math.atan2(q.x,-q.z)/D)-8;$('el').value=5}}
 if(S.view==='arr'&&(i==='az'||i==='el'||i==='mode'))pend=.3;if(i==='cdir'&&S.view==='arr')fields(false);cutUI();text()});
function graph(g:string,f?:string){$('scopes').dataset.g=g;if(f&&f!==fmode){fmode=f;spec=rdm=null}$('fcap').textContent=fmode==='map'?'Range-Doppler':'FFT, dBm';press('#fsel button',b=>b.dataset.f===fmode);press('#gsel button',b=>b.dataset.g===g&&(g==='range'||b.dataset.f===fmode));scopeA();scopeF()}
root.querySelectorAll<HTMLElement>('#gsel button').forEach(b=>b.onclick=()=>graph(b.dataset.g!,b.dataset.f));
root.querySelectorAll<HTMLElement>('#fsel button').forEach(b=>b.onclick=()=>graph($('scopes').dataset.g,b.dataset.f));
/* ---------- start ---------- */
reset();refresh();buildArr();text();graph('range');
let raf=0,last=performance.now(),tt=0;
const loop=(n:number)=>{const dt=clamp((n-last)/1000,0,.05);last=n;frame(dt);if((tt-=dt)<=0){tt=.12;text();scopeA();scopeF();scopeP();if(S.view==='air'&&S.cutAir==null)cutUI()}raf=requestAnimationFrame(loop)};
raf=requestAnimationFrame(loop);
return()=>{cancelAnimationFrame(raf);for(const x of[...rtP,...rtS])x.dispose();for(const s of[air,nf,fs])s.traverse((o:any)=>{o.geometry?.dispose();for(const m of[o.material].flat())m?.dispose?.()});posT.dispose();R.dispose();R.forceContextLoss()};
}
