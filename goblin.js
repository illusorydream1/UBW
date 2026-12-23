// 3D-гоблин: тело "лепится" из мягко склеенных форм. Позже можно заменить на модель художника.
const Goblin = (() => {
  const stage = document.getElementById("stage");
  const T = THREE;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias:true, alpha:true }); }
  catch (e) { stage.textContent = "3D is not supported"; return { wear(){}, react(){}, stop(){}, retext(){} }; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.85, 7.4); camera.lookAt(0, 1.52, 0);
  scene.add(new T.HemisphereLight(0xfff1dc, 0x2a1a30, 0.68));
  const sun = new T.DirectionalLight(0xfff0d8, 0.8); sun.position.set(2.5, 4.5, 4);
  sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.025;
  Object.assign(sun.shadow.camera, { left:-2, right:2, top:4, bottom:-1 }); scene.add(sun);
  const rim = new T.DirectionalLight(0xb02a3a, 1.0); rim.position.set(-3, 2.5, -2.5); scene.add(rim);
  const rim2 = new T.DirectionalLight(0xffa050, 0.4); rim2.position.set(3.5, 1, -2); scene.add(rim2);

  // ===== лепка: формы и их склейка =====
  const clamp = (v,a,b) => v<a?a:v>b?b:v;
  const smin = (a,b,k) => { const h = clamp(0.5+0.5*(b-a)/k,0,1); return b+(a-b)*h - k*h*(1-h); };
  const smax = (a,b,k) => -smin(-a,-b,k);
  const limb = (a,b,ra,rb) => { const bx=b[0]-a[0], by=b[1]-a[1], bz=b[2]-a[2], l=bx*bx+by*by+bz*bz;
    return (x,y,z) => { const px=x-a[0], py=y-a[1], pz=z-a[2], h=clamp((px*bx+py*by+pz*bz)/l,0,1);
      const dx=px-bx*h, dy=py-by*h, dz=pz-bz*h; return Math.sqrt(dx*dx+dy*dy+dz*dz)-(ra+(rb-ra)*h); }; };
  const oval = (c,r) => (x,y,z) => { const a=(x-c[0])/r[0], b=(y-c[1])/r[1], d=(z-c[2])/r[2];
    const k0=Math.sqrt(a*a+b*b+d*d), k1=Math.sqrt(a*a/(r[0]*r[0])+b*b/(r[1]*r[1])+d*d/(r[2]*r[2]));
    return k1 ? k0*(k0-1)/k1 : -Math.min(...r); };
  const blend = (parts,k) => (x,y,z) => { let d = parts[0](x,y,z); for (let i=1;i<parts.length;i++) d = smin(d, parts[i](x,y,z), k); return d; };
  const both = fn => [fn(-1), fn(1)];

  // превращает форму в гладкую сетку; uvBox нужен, чтобы наложить рисунок спереди
  function mesh3d(f, min, max, h, material, uvBox) {
    const n = [0,1,2].map(i => Math.ceil((max[i]-min[i])/h)+1), [nx,ny,nz] = n;
    const val = new Float32Array(nx*ny*nz), id = (i,j,k) => i+nx*(j+ny*k);
    for (let k=0;k<nz;k++) for (let j=0;j<ny;j++) for (let i=0;i<nx;i++) val[id(i,j,k)] = f(min[0]+i*h, min[1]+j*h, min[2]+k*h);
    const cell = new Int32Array(nx*ny*nz).fill(-1), pos=[], nor=[], col=[], uv=[], index=[];
    for (let k=0;k<nz-1;k++) for (let j=0;j<ny-1;j++) for (let i=0;i<nx-1;i++) {
      const v = []; let mask = 0;
      for (let c=0;c<8;c++) { v[c] = val[id(i+(c&1), j+(c>>1&1), k+(c>>2&1))]; if (v[c]<0) mask |= 1<<c; }
      if (mask===0 || mask===255) continue;
      let sx=0, sy=0, sz=0, count=0;
      for (let c=0;c<8;c++) for (const bit of [1,2,4]) {
        if (c&bit) continue; const d = c|bit; if ((v[c]<0)===(v[d]<0)) continue;
        const t = v[c]/(v[c]-v[d]);
        sx += (c&1)+(bit===1?t:0); sy += (c>>1&1)+(bit===2?t:0); sz += (c>>2&1)+(bit===4?t:0); count++;
      }
      const x=min[0]+(i+sx/count)*h, y=min[1]+(j+sy/count)*h, z=min[2]+(k+sz/count)*h, e=h*0.6;
      let gx=f(x+e,y,z)-f(x-e,y,z), gy=f(x,y+e,z)-f(x,y-e,z), gz=f(x,y,z+e)-f(x,y,z-e);
      const l=Math.hypot(gx,gy,gz)||1; gx/=l; gy/=l; gz/=l;
      cell[id(i,j,k)] = pos.length/3; pos.push(x,y,z); nor.push(gx,gy,gz);
      // затенение в складках
      let ao = 0; for (const d of [0.04,0.1]) ao += clamp(f(x+gx*d,y+gy*d,z+gz*d)/d,0,1)/2;
      const s = 0.5+0.5*ao; col.push(s,s,s);
      if (uvBox) uv.push((x-uvBox[0])/(uvBox[1]-uvBox[0]), (y-uvBox[2])/(uvBox[3]-uvBox[2]));
    }
    for (let k=1;k<nz-1;k++) for (let j=1;j<ny-1;j++) for (let i=1;i<nx-1;i++) {
      const a = val[id(i,j,k)] < 0;
      [[1,0,0],[0,1,0],[0,0,1]].forEach((d,ax) => {
        if (a === (val[id(i+d[0],j+d[1],k+d[2])] < 0)) return;
        const u = [(ax+1)%3, (ax+2)%3], q = [[1,1],[0,1],[0,0],[1,0]].map(o => {
          const c=[i,j,k]; c[u[0]]-=o[0]; c[u[1]]-=o[1]; return cell[id(...c)]; });
        if (q.includes(-1)) return;
        if (!a) q.reverse();
        index.push(q[0],q[1],q[2], q[0],q[2],q[3]);
      });
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos,3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor,3));
    g.setAttribute("color", new T.Float32BufferAttribute(col,3));
    if (uvBox) g.setAttribute("uv", new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    const m = new T.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
  }

  // ===== материалы и рисунки =====
  const mat = (color, o={}) => new T.MeshStandardMaterial({ color, roughness:0.75, ...o });
  let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const SKIN = "#6d9c3c";
  // кожа с пятнами; tattoos рисуются в координатах самой модели
  function skinMat(box, tattoos) {
    const c = document.createElement("canvas"); c.width = c.height = 1024;
    const g = c.getContext("2d"); g.fillStyle = SKIN; g.fillRect(0,0,1024,1024);
    for (let i=0;i<2600;i++) {
      g.fillStyle = ["#587f2c","#85b34a","#4f7430","#92a83f"][i%4]; g.globalAlpha = 0.08+rnd()*0.14;
      g.beginPath(); g.arc(rnd()*1024, rnd()*1024, 2+rnd()*rnd()*22, 0, 7); g.fill();
    }
    g.globalAlpha = 0.95; g.fillStyle = "#0d1b16";
    const sx = 1024/(box[1]-box[0]), sy = 1024/(box[3]-box[2]);
    g.setTransform(sx, 0, 0, -sy, -box[0]*sx, 1024+box[2]*sy);
    if (tattoos) tattoos(g);
    const t = new T.CanvasTexture(c); t.anisotropy = 8;
    return mat(0xffffff, { map:t, vertexColors:true, roughness:0.62 });
  }
  // острый небрежный нео-трайбл: тонкий ствол, длинные иглы и царапины "от руки"
  function flame(g, from, to, flip=1, wide=1) {
    const dx=to[0]-from[0], dy=to[1]-from[1], l=Math.hypot(dx,dy);
    const P = (t,o) => [from[0]+dx*t-dy*o*flip*wide, from[1]+dy*t+dx*o*flip*wide];
    const j = v => (rnd()-0.5)*v;                       // дрожь руки
    const shape = pts => { g.beginPath(); pts.forEach((p,i) => g[i?"lineTo":"moveTo"](...P(...p))); g.closePath(); g.fill(); };
    g.fillStyle = g.strokeStyle = "#060b09"; g.lineCap = "butt";
    // игла: широкое основание, изогнутое тело, очень острый конец
    const needle = (a, bend, tip, w) => { g.beginPath(); g.moveTo(...P(a[0]-w,a[1]));
      g.quadraticCurveTo(...P(bend[0],bend[1]), ...P(...tip));
      g.quadraticCurveTo(...P(bend[0]+w*1.3,bend[1]), ...P(a[0]+w,a[1])); g.fill(); };
    const spine = [...Array(6)].map((_,i) => [i/5 + j(0.05), (i%2?0.05:-0.05)*(i&&i<5?1:0) + j(0.03)]);
    needle(spine[0], [-0.04,0.06], [-0.24,-0.04], 0.022);
    for (let i=0;i<5;i++) {
      const [t0,o0] = spine[i], [t1,o1] = spine[i+1], m = [(t0+t1)/2, (o0+o1)/2], d = i%2?1:-1;
      shape([[t0-0.06,o0], [m[0]+j(0.05), m[1]+0.028], [t1+0.07,o1], [m[0]+j(0.05), m[1]-0.014]]);
      const len = 0.19+rnd()*0.14;
      const bend = [m[0]+0.05+j(0.06), m[1]+d*len*0.85], tip = [m[0]-0.17+j(0.12), m[1]+d*len];
      needle(m, bend, tip, 0.03);
      needle([m[0]+0.07, m[1]], [m[0]+0.13, m[1]-d*0.08], [m[0]+0.03+j(0.08), m[1]-d*(0.13+rnd()*0.08)], 0.017);
      needle([bend[0]-0.04, bend[1]-d*0.04], [bend[0]+0.07, bend[1]-d*0.02], [bend[0]+0.14+j(0.05), bend[1]+d*0.06], 0.011);
    }
    needle(spine[5], [1.08,-0.03], [1.25,0.04], 0.024);
    for (let i=0;i<16;i++) {                            // царапины "мимо линии"
      const t = rnd(), o = j(0.4), a = P(t,o), b = P(t+0.06+j(0.16), o+j(0.1));
      g.lineWidth = 0.0018+rnd()*0.0025; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
    }
  }
  const chestTattoo = g => { flame(g, [0.45,2.04], [-0.17,1.18], 1, 0.9); flame(g, [-0.44,1.98], [-0.14,1.62], -1, 0.8); };
  const armTattoo = s => g => flame(g, [s*0.07,0.02], [s*0.02,-1.02], s, 0.62);

  // ===== формы тела =====
  const torsoF = blend([
    oval([0,1.72,0],[0.44,0.34,0.27]), ...both(s=>oval([s*0.19,1.83,0.17],[0.23,0.16,0.14])),
    oval([0,1.40,0.02],[0.29,0.34,0.21]), ...both(s=>oval([s*0.09,1.47,0.19],[0.1,0.09,0.07])), ...both(s=>oval([s*0.085,1.31,0.19],[0.09,0.09,0.06])),
    ...both(s=>limb([s*0.04,2.14,-0.06],[s*0.46,1.93,-0.03],0.14,0.14)),
    limb([0,1.9,-0.02],[0,2.22,0.02],0.18,0.16),
    oval([0,1.14,0],[0.31,0.2,0.23])
  ], 0.08);
  const legsF = blend([
    oval([0,1.1,0],[0.3,0.2,0.22]),
    ...both(s=>limb([s*0.16,1.08,0],[s*0.25,0.7,0.04],0.18,0.115)),
    ...both(s=>limb([s*0.25,0.7,0.04],[s*0.28,0.3,0],0.12,0.085))
  ], 0.06);
  // рука в своих координатах: плечо в нуле, s = -1 левая, 1 правая; есть локоть
  const elbow = s => [s*0.04,-0.52,-0.01];
  const upperF = s => blend([ oval([s*0.02,-0.03,0],[0.21,0.21,0.19]), limb([0,-0.1,0],elbow(s),0.15,0.11), oval([s*0.01,-0.3,0.04],[0.14,0.19,0.13]) ], 0.05);
  const foreF = s => { const fingers = [-1.5,-0.5,0.5,1.5].map(i =>
      blend([ limb([s*0.02+i*0.05,-1.11,0.1],[s*0.02+i*0.058,-1.23,0.15],0.035,0.03),
              limb([s*0.02+i*0.058,-1.23,0.15],[s*0.01+i*0.05,-1.31,0.11],0.03,0.021) ], 0.02));
    const base = blend([ oval(elbow(s),[0.11,0.11,0.11]), limb(elbow(s),[s*0.03,-0.93,0.08],0.14,0.08),
      oval([s*0.02,-1.06,0.09],[0.12,0.12,0.075]), limb([s*-0.07,-1.0,0.11],[s*-0.13,-1.15,0.18],0.047,0.028) ], 0.05);
    return (x,y,z) => { let d = base(x,y,z); if (y < -0.95) for (const f of fingers) d = smin(d, f(x,y,z), 0.022); return d; };
  };
  const upperBox = s => [[-0.34,-0.68,-0.28],[0.34,0.24,0.3]];
  const foreBox = s => [[-0.34,-1.38,-0.24],[0.34,-0.36,0.3]];

  const skull = oval([0,0.45,-0.02],[0.37,0.36,0.35]);
  const faceBase = blend([
    skull,
    oval([0,0.22,0.1],[0.29,0.19,0.27]),                      // челюсть
    oval([0,0.1,0.25],[0.13,0.085,0.11]),                     // подбородок
    ...both(s=>oval([s*0.21,0.33,0.21],[0.12,0.09,0.11])),    // скулы
    ...both(s=>limb([s*0.04,0.52,0.32],[s*0.28,0.6,0.22],0.062,0.05)) // брови
  ], 0.07);
  const nose = blend([ limb([0,0.5,0.31],[0,0.37,0.5],0.045,0.06), limb([0,0.37,0.5],[0,0.27,0.62],0.06,0.035),
    ...both(s=>oval([s*0.065,0.34,0.41],[0.055,0.045,0.06])) ], 0.035);
  const ears = both(s => { const a = limb([s*0.3,0.42,-0.1],[s*0.66,0.55,-0.22],0.13,0.075), b = limb([s*0.66,0.55,-0.22],[s*0.99,0.72,-0.3],0.075,0.008);
    const hollow = limb([s*0.42,0.47,-0.02],[s*0.78,0.61,-0.14],0.06,0.015);
    return (x,y,z) => smax(smin(a(x,y,z), b(x,y,z), 0.03), -hollow(x,y,z), 0.03); });
  const sockets = both(s=>oval([s*0.14,0.45,0.34],[0.085,0.06,0.08]));
  const mouth = limb([-0.14,0.19,0.37],[0.14,0.19,0.37],0.03,0.03);
  const headF = (x,y,z) => {
    let d = faceBase(x,y,z);
    for (const c of sockets) d = smax(d, -c(x,y,z), 0.035);
    d = smin(d, nose(x,y,z), 0.035);
    d = smax(d, -mouth(x,y,z), 0.02);
    for (const e of ears) d = smin(d, e(x,y,z), 0.05);
    return d;
  };

  // ===== сборка =====
  const root = new T.Group(); scene.add(root);
  function add(parent, geo, material, pos=[0,0,0], rot=[0,0,0], scale=[1,1,1]) {
    const m = new T.Mesh(geo, material); m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  const gold = mat(0xffbe33, { metalness:0.65, roughness:0.28, emissive:0x3a2400 });
  const ivory = mat(0xe8dcb8, { roughness:0.45 });
  const red = mat(0xa81e17, { vertexColors:true, roughness:0.45 });
  const sole = mat(0x2c1a12);
  const torus = (r,t,arc) => new T.TorusGeometry(r,t,10,36,arc);
  const cone = (r,h) => new T.ConeGeometry(r,h,10);
  const ball = r => new T.SphereGeometry(r,24,18);
  const tube = (pts, r, material, parent=root, closed=false) =>
    add(parent, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)), closed), 80, r, 8, closed), material);
  // точка на передней (dir=1) или задней (dir=-1) поверхности
  const surf = (f,x,y,off=0,dir=1) => { let z = dir; for (let i=0;i<90;i++) { const d = f(x,y,z)-off; if (d<0.004) break; z -= dir*Math.max(d*0.8,0.004); } return z; };

  // постамент
  add(root, new T.CylinderGeometry(1.0,1.12,0.14,48), mat(0x26222a, { roughness:0.95 }), [0,-0.07,0]);
  add(root, torus(0.86,0.018), mat(0x8a7440, { metalness:0.6, roughness:0.4 }), [0,0.005,0], [Math.PI/2,0,0]);

  const torsoBox = [-0.75,0.75,0.9,2.45];
  root.add(mesh3d(torsoF, [-0.68,0.9,-0.4], [0.68,2.4,0.45], 0.022, skinMat(torsoBox, chestTattoo), torsoBox));
  root.add(mesh3d(legsF, [-0.48,0.2,-0.3], [0.48,1.32,0.32], 0.022, skinMat([-0.5,0.5,0.2,1.32]), [-0.5,0.5,0.2,1.32]));

  // forearm - группа с центром в локте; inner держит всё в координатах руки
  const arms = [-1,1].map(s => {
    const a = new T.Group(); a.position.set(s*0.55,1.89,-0.02); a.rotation.z = s*0.27; root.add(a);
    const fore = new T.Group(); fore.position.set(...elbow(s)); a.add(fore);
    const inner = new T.Group(); inner.position.set(...elbow(s).map(v=>-v)); fore.add(inner);
    const uvb = [-0.4,0.4,-1.4,0.24], skinA = skinMat(uvb, armTattoo(s));
    a.add(mesh3d(upperF(s), ...upperBox(s), 0.018, skinA, uvb));
    inner.add(mesh3d(foreF(s), ...foreBox(s), 0.018, skinA, uvb));
    add(inner, torus(0.092,0.022), gold, [s*0.03,-0.91,0.075], [Math.PI/2-0.2,0,0], [1,1,2.2]);
    const thumb = new T.Group(); thumb.visible = false; inner.add(thumb);   // палец вверх
    add(thumb, new T.CylinderGeometry(0.035,0.048,0.17,16), mat(0x6d9c3c), [-s*0.05,-1.04,0.22], [Math.PI/2,0,0]);
    add(thumb, ball(0.035), mat(0x6d9c3c), [-s*0.05,-1.04,0.305]);
    return { s, a, fore, inner, thumb };
  });

  // трусы
  const briefs = (x,y,z) => Math.max(Math.min(legsF(x,y,z), torsoF(x,y,z))-0.025, y-1.22, 0.83-y);
  root.add(mesh3d(briefs, [-0.48,0.8,-0.32], [0.48,1.26,0.34], 0.018, mat(0x3b2f6b, { vertexColors:true })));
  const belt = []; for (let i=0;i<24;i++) { const a=i/24*Math.PI*2, dx=Math.sin(a), dz=Math.cos(a); let r=0.6;
    for (let k=0;k<90;k++) { const d = torsoF(dx*r,1.21,dz*r)-0.03; if (d<0.004) break; r -= Math.max(d*0.8,0.004); }
    belt.push([dx*r,1.21,dz*r]); }
  tube(belt, 0.018, mat(0xd8d2c4), root, true);

  // сапоги
  [-1,1].forEach(s => {
    const boot = blend([ limb([s*0.278,0.45,0],[s*0.285,0.14,0],0.13,0.12), limb([s*0.285,0.13,0.02],[s*0.33,0.105,0.25],0.125,0.11) ], 0.06);
    const f = (x,y,z) => Math.max(boot(x,y,z), 0.035-y, y-0.53);
    const cx = s*0.3;
    root.add(mesh3d(f, [cx-0.19,0,-0.19], [cx+0.19,0.56,0.4], 0.016, red));
    root.add(mesh3d((x,y,z)=>Math.max(boot(x,y,z)-0.016, 0.01-y, y-0.065), [cx-0.21,0,-0.2], [cx+0.21,0.09,0.42], 0.014, sole));
    add(root, torus(0.135,0.027), gold, [s*0.278,0.515,0], [Math.PI/2,0,0]);
    add(root, torus(0.128,0.012), sole, [s*0.282,0.3,0], [Math.PI/2,0,0]);
    add(root, new T.BoxGeometry(0.075,0.06,0.025), gold, [s*0.283,0.3,0.13]);
  });

  // голова
  const head = new T.Group(); head.position.set(0,2.09,0.08); head.scale.setScalar(1.04); root.add(head);
  const faceBox = [-1.05,1.05,-0.05,0.9];
  head.add(mesh3d(headF, [-1.04,-0.03,-0.45], [1.04,0.86,0.68], 0.016, skinMat(faceBox, g => {
    flame(g, [0.13,0.83], [0.31,0.2], -1, 0.45);
  }), faceBox));
  // красные сонные глаза: сосуды на белке и тяжёлые веки
  const ec = document.createElement("canvas"); ec.width = 512; ec.height = 256;
  const eg = ec.getContext("2d"); eg.fillStyle = "#e8958a"; eg.fillRect(0,0,512,256);
  eg.strokeStyle = "#b30f12"; eg.lineCap = "round";
  for (let i=0;i<70;i++) { let x = rnd()*512, y = 40+rnd()*176; eg.lineWidth = 1+rnd()*3; eg.beginPath(); eg.moveTo(x,y);
    for (let j=0;j<4;j++) { x += (rnd()-0.5)*50; y += (rnd()-0.5)*40; eg.lineTo(x,y); } eg.stroke(); }
  const eyeWhite = mat(0xffffff, { map:new T.CanvasTexture(ec), roughness:0.12, emissive:0x3a0505 });
  const iris = mat(0x8e1409, { roughness:0.1, emissive:0x2a0000 }), black = mat(0x0b0705, { roughness:0.1 });
  const lidSkin = mat(0x55732f), lidEdge = mat(0x8a3a34);
  const eyes = [-1,1].map(s => { const e = new T.Group(); e.position.set(s*0.14,0.45,0.278); head.add(e);
    add(e, ball(0.064), eyeWhite); add(e, ball(0.032), iris, [0,-0.008,0.047], [0,0,0], [1,1,0.6]);
    add(e, ball(0.017), black, [0,-0.008,0.064], [0,0,0], [1,1,0.6]);
    add(e, ball(0.006), mat(0xffffff, { emissive:0xffffff }), [0.012,0.002,0.076]);
    const lid = new T.Group(); lid.position.copy(e.position); lid.rotation.set(0.12,0,s*0.1); head.add(lid);
    add(lid, new T.SphereGeometry(0.081,32,16,0,Math.PI*2,0,1.5), lidSkin);
    add(lid, torus(0.0805,0.006,Math.PI), lidEdge, [0,0.006,0], [Math.PI/2,0,0]);
    add(lid, new T.SphereGeometry(0.075,32,10,0,Math.PI*2,2.2,0.95), lidSkin);
    return e; });
  add(head, ball(0.1), mat(0x1c0807), [0,0.18,0.27], [0,0,0], [1.4,0.35,0.8]);
  [-0.09,-0.045,0,0.045,0.09].forEach(x => add(head, cone(0.018,0.045), ivory, [x,0.205,surf(headF,x,0.228)-0.012], [Math.PI,0,0]));
  [-1,1].forEach(s => {
    add(head, cone(0.032,0.15), ivory, [s*0.135,0.215,surf(headF,s*0.135,0.14)+0.005], [-0.1,0,-s*0.18]);
    add(head, torus(0.055,0.012), gold, [s*0.62,0.44,-0.18], [0,0,0]);
    add(head, torus(0.035,0.009), gold, [s*0.76,0.5,-0.22], [0,0,0]);
    const brow = []; for (let i=0;i<4;i++) { const x=s*(0.07+i*0.06), y=0.53+i*0.022; brow.push([x,y,surf(headF,x,y)]); }
    tube(brow, 0.016, mat(0x1d1533), head);
  });
  add(head, torus(0.056,0.012,Math.PI*1.55), gold, [0,0.265,0.625], [0,0,Math.PI*0.72]); // септум
  [-1,1].forEach(s => add(head, ball(0.018), gold, [s*0.043,0.226,0.625]));
  // ирокез и борода из прядей
  const hair = mat(0x241a45, { roughness:0.5 });
  const lock = (pts,r) => { const curve = new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const g = new T.TubeGeometry(curve, 16, r, 7), p = g.attributes.position, c = new T.Vector3(), v = new T.Vector3();
    for (let i=0;i<=16;i++) { curve.getPointAt(i/16,c); for (let j=0;j<=7;j++) { const k=i*8+j;
      v.fromBufferAttribute(p,k).sub(c).multiplyScalar(1-i/16*0.95).add(c); p.setXYZ(k,v.x,v.y,v.z); } }
    g.computeVertexNormals(); mohawk.push(add(head, g, hair)); };
  const mohawk = [];
  const firstBeard = 34;
  for (let i=0;i<34;i++) { const a = -0.55 + i/33*2.3, x = (rnd()-0.5)*0.09;
    const y = 0.45+Math.cos(a)*0.345, z = -0.02-Math.sin(a)*0.335, len = 0.2+Math.sin(i/33*Math.PI)*0.08;
    lock([[x,y,z],[x*1.2,y+Math.cos(a)*len*0.7,z-Math.sin(a)*len*0.7-0.03],[x*1.4,y+Math.cos(a)*len-0.02,z-Math.sin(a)*len-0.12]], 0.035); }
  for (let i=0;i<9;i++) { const x=(i-4)*0.024, z=surf(headF,x,0.09)-0.02, len=0.17-Math.abs(i-4)*0.022;
    lock([[x,0.1,z],[x*1.15,0.02,z+0.045],[x*0.8,0.08-len,z+0.02]], 0.022); }

  // блант
  const blunt = new T.Group(); blunt.position.set(0.1,0.188,0.37); blunt.rotation.set(0.12,0.62,0); head.add(blunt);
  add(blunt, new T.CylinderGeometry(0.033,0.025,0.4,12), mat(0x6e431f, { roughness:0.95 }), [0,0,0.19], [Math.PI/2,0,0]);
  add(blunt, new T.CylinderGeometry(0.035,0.035,0.035,12), mat(0x8d8a85), [0,0,0.4], [Math.PI/2,0,0]);
  add(blunt, ball(0.031), mat(0xff7a1a, { emissive:0xff4400 }), [0,0,0.42]);
  const puff = document.createElement("canvas"); puff.width = puff.height = 64;
  const pg = puff.getContext("2d"), grad = pg.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,"rgba(225,225,235,1)"); grad.addColorStop(1,"rgba(225,225,235,0)"); pg.fillStyle = grad; pg.fillRect(0,0,64,64);
  const puffMap = new T.CanvasTexture(puff);
  const smoke = [...Array(10)].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map:puffMap, transparent:true, depthWrite:false })); scene.add(s); return s; });

  // ===== золотая цепь: лежит поверх того, что надето на груди =====
  let chain;
  function makeChain(off) {
    if (chain) root.remove(chain);
    chain = new T.Group(); root.add(chain);
    const pts = []; for (let i=-10;i<=10;i++) { const u=i/10, x=u*0.25, y=1.6+0.46*u*u; pts.push(new T.Vector3(x,y,surf(torsoF,x,y,off+0.02))); }
    const curve = new T.CatmullRomCurve3(pts), link = torus(0.034,0.012), up = new T.Vector3(1,0,0);
    for (let i=0;i<=30;i++) { const m = add(chain, link, gold); curve.getPointAt(i/30, m.position);
      m.quaternion.setFromUnitVectors(up, curve.getTangentAt(i/30)); if (i%2) m.rotateX(Math.PI/2); }
    add(chain, new T.CylinderGeometry(0.075,0.075,0.026,24), gold, [0,1.54,surf(torsoF,0,1.54,off+0.025)], [Math.PI/2,0,0]);
    add(chain, torus(0.052,0.008), gold, [0,1.54,surf(torsoF,0,1.54,off+0.025)+0.015]);
  }
  makeChain(0);

  // ===== одежда по фигуре =====
  const cache = {};
  const shape = (key, make) => cache[key] || (cache[key] = make());
  const worn = {};
  function wear(cat, p) {
    (worn[cat]||[]).forEach(o => o.parent.remove(o)); delete worn[cat];
    if (p) {
      const list = worn[cat] = [];
      const m = mat(p.color, { vertexColors:true, roughness:0.88 });
      const plain = mat(p.color, { roughness:0.88 });   // для деталей без затенения
      const put = (parent, obj) => { parent.add(obj); list.push(obj); return obj; };
      // готовую форму берём из кэша и красим в нужный цвет
      const cloth = (parent, key, f, min, max) => { const o = shape(key, () => mesh3d(f,min,max,0.02,m)).clone(); o.material = m; return put(parent,o); };
      if (cat==="tee" || cat==="hoodie") {
        const h = cat==="hoodie", off = h?0.055:0.028;
        const body = (x,y,z) => Math.max(torsoF(x,y,z)-off, (h?1.12:1.16)-y, -(Math.hypot(x,z-0.02)-0.19), y-2.3);
        cloth(root, cat, body, [-0.72,1.08,-0.45], [0.72,2.34,0.5]);
        arms.forEach(({s, a, inner}) => {
          const u = upperF(s), f = foreF(s);
          cloth(a, cat+"u"+s, (x,y,z) => Math.max(u(x,y,z)-off, (h?-0.7:-0.36)-y), ...upperBox(s));
          if (h) cloth(inner, "fore"+s, (x,y,z) => Math.max(f(x,y,z)-off, -0.9-y), ...foreBox(s));
        });
        if (h) {
          const outer = oval([0,2.08,-0.22],[0.34,0.25,0.2]), inner = oval([0,2.18,-0.13],[0.25,0.2,0.16]);
          cloth(root, "hood", (x,y,z) => Math.max(outer(x,y,z), -inner(x,y,z)), [-0.4,1.8,-0.46], [0.4,2.36,0.06]);
          [-1,1].forEach(s => list.push(tube([2.0,1.9,1.78,1.68].map(y => [s*0.11,y,surf(torsoF,s*0.11,y,0.08)]), 0.012, mat(0xd8d2c4))));
          list.push(tube([-0.24,-0.12,0,0.12,0.24].map(x => [x,1.38,surf(torsoF,x,1.38,0.062)]), 0.012, plain));
        }
        if (p.print) {
          const g = new T.PlaneGeometry(0.42,0.42,24,24), v = g.attributes.position;
          for (let i=0;i<v.count;i++) { const x=v.getX(i), y=v.getY(i)+1.66; v.setXYZ(i, x, y, surf(torsoF,x,y,off+0.012)); }
          put(root, new T.Mesh(g, new T.MeshStandardMaterial({ transparent:true, map:new T.TextureLoader().load(p.print) })));
        }
      }
      if (cat==="pants") {
        const f = (x,y,z) => Math.max(Math.min(legsF(x,y,z), torsoF(x,y,z))-0.048, y-1.245, 0.44-y);
        cloth(root, "pants", f, [-0.52,0.4,-0.36], [0.52,1.3,0.38]);
      }
      if (cat==="hat") {
        const dome = oval([0,0.49,-0.03],[0.4,p.type==="beanie"?0.4:0.355,0.39]);
        const line = (y,z) => 0.6 + z*0.12 - y;
        cloth(head, "hat"+p.type, (x,y,z) => Math.max(dome(x,y,z), line(y,z)), [-0.46,0.5,-0.48], [0.46,0.94,0.42]);
        if (p.type==="cap") list.push(add(head, new T.CylinderGeometry(0.25,0.25,0.028,40), plain, [0,0.645,0.36], [0.08,0,0], [1,1,0.9]));
        if (p.type==="beanie") list.push(add(head, torus(0.38,0.05), plain, [0,0.61,-0.02], [Math.PI/2-0.12,0,0]));
        if (p.type==="bucket") list.push(add(head, new T.CylinderGeometry(0.385,0.54,0.14,40,1,true), mat(p.color,{side:T.DoubleSide}), [0,0.57,-0.02], [-0.12,0,0]));
      }
      if (cat==="acc") {
        if (p.type==="glasses") {
          const lens = mat(p.color, { roughness:0.08, metalness:0.6 });
          [-1,1].forEach(s => { list.push(add(head, new T.CylinderGeometry(0.095,0.095,0.02,24), lens, [s*0.14,0.45,0.42], [Math.PI/2,0,0], [1.15,1,0.75]));
            list.push(tube([[s*0.24,0.47,0.42],[s*0.36,0.49,0.22],[s*0.39,0.46,-0.08]], 0.012, gold, head)); });
          list.push(tube([[-0.05,0.48,0.43],[0,0.5,0.47],[0.05,0.48,0.43]], 0.01, gold, head));
        }
        if (p.type==="chain") {
          const silver = mat(p.color, { metalness:0.7, roughness:0.25 });
          list.push(tube([-0.3,-0.22,-0.11,0,0.11,0.22,0.3].map(x => { const y=1.35+x*x*7.4; return [x,y,surf(torsoF,x,y,0.095)]; }), 0.028, silver));
        }
        if (p.type==="bag") {
          [1,-1].forEach(dir => list.push(tube([...Array(9)].map((_,i) => { const x=-0.32+i*0.082, y=2.08-i*0.108; return [x,y,surf(torsoF,x,y,0.075,dir)]; }), 0.028, plain)));
          cloth(root, "bag", blend([oval([0.36,1.18,0.3],[0.2,0.16,0.12]), oval([0.36,1.26,0.32],[0.19,0.07,0.13])],0.02), [0.1,0.98,0.12], [0.62,1.38,0.5]);
        }
      }
    }
    mohawk.slice(0,firstBeard).forEach(o => o.visible = !worn.hat);
    if (cat==="tee" || cat==="hoodie") makeChain(worn.hoodie ? 0.06 : worn.tee ? 0.032 : 0);
  }

  // ===== 5 анимаций одобрения =====
  const bubble = document.createElement("div"); bubble.id = "bubble"; bubble.hidden = true; stage.appendChild(bubble);
  const wave = (k,n) => Math.sin(k*Math.PI*2*n);
  // k идёт от 0 до 1. L, R: плечо [x,z] и локоть [x,z] (z уже "наружу")
  const ANIMS = {
    tee: { time:3.2, pose:k => ({
      L:[-0.25,0.6,-1.2,-0.1], R:[-0.25,0.6,-1.2,-0.1],
      head: k<0.65 ? [0.5, wave(k/0.65,1)*0.4] : [0.18+wave((k-0.65)/0.35,2)*0.25, 0] }) },
    hoodie: { time:3.4, pose:k => ({
      L:[0,1.45,0,1.6+wave(k,3)*0.15], R:[0,1.45,0,1.6+wave(k,3)*0.15],
      head:[0.05, k<0.35 ? -0.65 : k<0.7 ? 0.65 : 0], hop: Math.abs(wave(k,3))*0.03 }) },
    pants: { time:2.8, pose:k => { const t = Math.min(1,k/0.65), turn = t*t*(3-2*t);
      return { L:[0,0.8,0,0.3], R:[0,0.8,0,0.3], spin: turn*Math.PI*2, hop: k<0.65 ? Math.sin(t*Math.PI)*0.25 : 0,
        head: [k>0.65 ? 0.55 : 0, k>0.65 ? wave((k-0.65)/0.35,1)*0.35 : 0] }; } },
    hat: { time:3, pose:k => ({
      L:[0,0.3,-0.3,0], R:[-0.3,1.9,0,2.0+wave(k,4)*0.1],
      head:[-0.1+wave(k,2)*0.07, 0.2], tilt: 0.12 }) },
    acc: { time:3, thumb:true, pose:k => ({
      L:[0.1,0.35,-0.2,0], R:[-0.55,0.3,-1.2,0],
      head:[0.1+Math.max(0,wave(k,3))*0.3, 0.15], hop: Math.abs(wave(k,3))*0.06 }) }
  };
  let anim = null;
  function react(cat) {
    anim = { ...ANIMS[cat], start: performance.now() };
    bubble.dataset.cat = cat;
    bubble.textContent = t().say[cat]; bubble.hidden = false;
    arms[1].thumb.visible = !!anim.thumb;
  }
  function stop() { anim = null; bubble.hidden = true; arms[1].thumb.visible = false; }

  // ===== взгляд за мышкой =====
  let mx = 0, my = 0;
  addEventListener("pointermove", e => {
    const r = stage.getBoundingClientRect();
    mx = clamp((e.clientX - r.left - r.width/2) / (innerWidth/2), -1, 1);
    my = clamp((e.clientY - r.top - r.height*0.3) / (innerHeight/2), -1, 1);
  });
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h); camera.aspect = w/h; camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize); resize();
  const tip = new T.Vector3();
  const look = { x:0, y:0, turn:0 };   // куда гоблин смотрит сам по себе
  renderer.setAnimationLoop(ms => {
    const t = ms/1000;
    look.x += (my*0.3 - look.x)*0.1; look.y += (mx*0.75 - look.y)*0.1; look.turn += (mx*0.45 - look.turn)*0.05;
    let w = 0, pose = null;   // w: насколько сильно анимация перекрывает обычную позу
    if (anim) {
      const k = (performance.now()-anim.start)/(anim.time*1000);
      if (k >= 1) stop();
      else { pose = anim.pose(k); w = clamp(Math.min(k, 1-k)/0.15, 0, 1); w = w*w*(3-2*w); }
    }
    const mix = (from,to) => from + (to-from)*w;
    head.rotation.x = mix(look.x, pose ? pose.head[0] : 0);
    head.rotation.y = mix(look.y, pose ? pose.head[1] : 0);
    head.rotation.z = mix(0, pose?.tilt || 0);
    root.rotation.y = mix(look.turn, 0) + (pose?.spin || 0);   // полный круг не смешиваем, чтобы не дёргался
    root.position.y = mix(0, pose?.hop || 0);
    arms.forEach(({s, a, fore}) => {
      const p = pose ? (s<0 ? pose.L : pose.R) : [0,0.27,0,0];
      a.rotation.x = mix(0, p[0]); a.rotation.z = s*mix(0.27, p[1]);
      fore.rotation.x = mix(0, p[2]); fore.rotation.z = s*mix(0, p[3]);
    });
    eyes.forEach(e => e.rotation.set(my*0.3, mx*0.45, 0));
    head.position.y = 2.09 + Math.sin(t*2)*0.008;
    blunt.localToWorld(tip.set(0,0,0.45));
    smoke.forEach((s,i) => { const k = (t*0.28 + i/10) % 1;
      s.position.set(tip.x + Math.sin(k*8+i)*0.07*k, tip.y + k*0.85, tip.z);
      s.scale.setScalar(0.05 + k*0.32); s.material.opacity = 0.5*(1-k); });
    renderer.render(scene, camera);
  });
  const retext = () => { if (anim) bubble.textContent = t().say[bubble.dataset.cat]; };
  return { wear, react, stop, retext };
})();
