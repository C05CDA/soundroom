import { clubRig } from "./lighting.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const canvas = document.getElementById("view");
const renderer = new T.WebGLRenderer({ canvas });
const camera = new T.PerspectiveCamera(64, 1, 0.022, 400);

const sides = [-1, 1],
  black = 0x141326,
  steel = 0x484966,
  ivory = 0xffecd4,
  cyan = 0x67faff,
  amber = 0xff963d,
  pink = 0xff4479;
let scene, pieces, pose, theme;
const lamps = new Float32Array(12);
window.speakerLights = (levels) => {
  for (let i = 0; i < levels.length; i++) {
    if (Math.abs(lamps[i] - levels[i]) > 0.015 || (!levels[i] && lamps[i])) {
      lamps[i] = levels[i];
      dirty = true;
    }
  }
};
let rig;
const effects = new T.Vector4();
const wash = new T.Vector4(0, 0, 0, 0);
const gels = [new T.Color(0x27ecff), new T.Color(0x964aff)];
const rhythm = new T.Vector3();
let dancer = null,
  beams = [];
const random = (n) => Math.abs(Math.sin(n * 134.349) * 6571) % 1;
const themes = {
  suite: [0x132d40, cyan, amber],
  grand: [0x4b2643, 0xffcf78, pink],
  mono: [0x2d233a, cyan, amber],
  cathedral: [0x322c50, 0xffb565, 0x827aff],
  warehouse: [0x311943, pink, cyan],
  studio: [0x302343, 0xff945d, 0x7755ff],
  club: [0x480e3a, 0xff1857, 0x6330ff],
  arena: [0x141c53, 0x2ccfff, 0x5050ff],
  cinema: [0x261531, 0xff3769, 0x9c5eff],
  theatre: [0x42142f, 0xffb03e, 0xfc2449],
  festival: [0xff905d, 0xff4890, 0x412cdd],
  car: [0x130f35, cyan, pink],
  suv: [0x1d2549, amber, cyan],
  living: [0x442034, 0xffae52, 0xc35779],
};
function rgb(c) {
  return new T.Vector3(
    (c >> 16) / 255,
    ((c >> 8) & 255) / 255,
    (c & 255) / 255,
  );
}
// Snap projected vertices to a subpixel grid and quantize with ordered dithering.
function material(r) {
  return new T.ShaderMaterial({
    uniforms: {
      music: { value: rhythm },
      wash: { value: wash },
      effects: { value: effects },
      gels: { value: gels },
      lamps: { value: lamps },
      mist: { value: rgb(theme[0]) },
      depth: { value: r.d },
      key: { value: rgb(theme[1]) },
      rim: { value: rgb(theme[2]) },
      span: { value: r.w },
    },
    vertexShader: `

 attribute vec4 paint;
 attribute vec3 motion;
 uniform vec3 music;
 varying vec4 pigment; varying vec3 pos; varying vec3 norm;
 void main(){
 pos=position;norm=normal;pigment=paint;
 vec3 point=position;
 // Phase varies by person. Feet stay grounded while legs bend and shoulders sway.
 if(motion.x<0.){
   // Pivot the seated head around the neck. Each listener keeps an individual phase.
   float phase=-motion.x;
   float nod=music.y*(.18+.16*sin(phase))+music.z*.26*sin(music.x*3.1+phase);
   float tilt=music.z*.34*sin(music.x*1.9+phase);
   vec2 local=position.yz-motion.yz;
   local.x+=.18;
   point.yz=mat2(cos(nod),-sin(nod),sin(nod),cos(nod))*local+motion.yz-vec2(.18,0.);
   point.x+=tilt*local.x;
   point.y-=.03*music.y*(.7+.3*cos(phase));
 }
 if(motion.x>0.){
   float phase=motion.x;
   float hit=music.y*(.65+.32*sin(phase));
   float sway=sin(music.x*3.4+phase)*music.z;
   float weight=clamp(position.y/max(.1,motion.y-.68),0.,1.);
   point.y-=weight*hit*.17;
   point.x+=weight*(sway*.135+hit*.05);
   if(motion.z!=0.){
     float reach=clamp((position.y-motion.y+.36)/.56,0.,1.);
     point.x+=reach*motion.z*hit*.16;
     point.y+=reach*hit*.15;
   }
 }
 vec4 p=projectionMatrix*modelViewMatrix*vec4(point,1.);
 gl_Position=p;
 }`,
    fragmentShader: `
 uniform vec3 gels[2]; uniform vec4 wash,effects; uniform float lamps[12]; uniform vec3 music;uniform vec3 mist,key,rim;uniform float depth,span;
 varying vec4 pigment; varying vec3 pos;varying vec3 norm;
 void main(){
 vec3 n=normalize(norm);
 vec3 q=floor(pos*32.);
 float noise=fract(sin(dot(mod(q,512.),vec3(5.71,7.19,3.54)))*3214.);
 float t=clamp(pos.x/span+.5,0.,1.);
 vec3 light=mix(key,rim,t);
 float bright=.6+.24*n.y+.16*n.z-.1*n.x;
 vec3 c=pigment.rgb*(bright+.36*light+noise*.115);
 if(pigment.a<-.5){
   float signal=lamps[int(-pigment.a-.5)];
   float threshold=fract(-pigment.a+.001)*1.6;
   signal*=smoothstep(threshold,threshold+.09,signal);
   c=pigment.rgb*(.12+1.6*signal)+vec3(.18*signal);
 }else if(pigment.a>2.5){
 float bar=music.z*8.+music.y*4.+sin(music.x*8.+floor(pos.x*10.))*1.4;
 c=pigment.rgb*(.18+.82*step(pigment.a-3.,bar));
 }else if(pigment.a>1.5){
 float seam=step(.024,fract(pos.x*3.))*step(.012,fract(pos.z*.68+floor(pos.x*3.)*.45));
 c*=.64+.27*seam+.2*fract(q.x*.377);
 }else if(pigment.a>.5)c=pigment.rgb*(.94+.16*music.y+.12*music.z);

 else c+=light*.1*max(0.,dot(n,normalize(vec3(-pos.x,.7,1.))));
 if(pigment.a>=0.&&pigment.a<.5)c+=light*.1*music.y*max(0.,n.y+.2);
 if(wash.w>.5 && pigment.a>=0.){
 float band=.5+.5*cos(wash.x*2.-abs(pos.x)*.76-pos.z*.46);
 vec3 gel=mix(gels[0],gels[1],band);
 c*=.53+.25*wash.y;
 c+=gel*wash.y*(.14+.26*band+.08*wash.z);
 if(pigment.a>.5 && pigment.a<1.5)c=mix(c,gel*(.45+.84*band),.75);
 float clock=effects.x;
 if(pigment.a>.5 && pigment.a<1.5){
 float pixel=sin(floor(pos.y*5.)*.46+floor(pos.z)*.77+abs(pos.x)*2.-wash.x*3.);
 c+=gel*effects.z*smoothstep(.35,1.,pixel)*.66;
 }
 if(pos.y<.03||abs(pos.x)>8.3||pos.z<.7){
 vec2 uv=pos.y<.03?pos.xz:(abs(pos.x)>8.3?pos.zy:pos.xy);
 vec2 local=mod(uv,6.)-3.;
 float rose=cos(6.*atan(local.y,local.x+.0001)+clock*1.7);
 float ring=abs(length(local)-1.48-rose*.52);
 c+=gel*(1.-smoothstep(.05,.24,ring))*wash.y*.43;
 vec2 tiles=uv*1.85+vec2(sin(clock*.42+uv.y*.27),clock*.43);
 float seed=fract(sin(dot(floor(tiles),vec2(13.7,46.3)))*763.);
 float spot=length(fract(tiles)-.25-seed*.5);
 c+=vec3(.99,.88,.69)*effects.y*step(.6,seed)*(1.-smoothstep(.03,.18,spot));
 }
 c*=effects.w;
 }
 float f=length(pos-cameraPosition)/depth;
 c=mix(c,mist,clamp(f*f*.65,0.,.86));
 vec2 p=mod(floor(gl_FragCoord.xy),4.);
 float d=mod(p.x+2.*p.y,4.)*.25+mod(floor(p.x*.5)+2.*floor(p.y*.5),4.)*.0625;
 gl_FragColor=vec4(floor(c*31.+d)/31.,1.);
 }`,
  });
}
function add(g, x, y, z, c, kind = 0, rot = 0) {
  if (g.index) g = g.toNonIndexed();
  g.rotateY(rot);
  g.translate(x, y, z);
  g.computeVertexNormals();
  let a = new Float32Array(g.attributes.position.count * 4);
  const v = [...rgb(c).toArray(), kind];
  for (let i = 0; i < a.length; i += 4) a.set(v, i);
  g.setAttribute("paint", new T.BufferAttribute(a, 4));
  const m = new Float32Array(g.attributes.position.count * 3);
  if (dancer) for (let i = 0; i < m.length; i += 3) m.set(dancer, i);
  g.setAttribute("motion", new T.BufferAttribute(m, 3));
  pieces.push(g);
}
function box(x, y, z, w, h, d, c = black, k = 0, rot = 0) {
  add(new T.BoxGeometry(w, h, d), x, y, z, c, k, rot);
}
function disc(x, y, z, r, c, k = 0) {
  add(
    new T.CylinderGeometry(r, r, 0.008, 12).rotateX(Math.PI / 2),
    x,
    y,
    z,
    c,
    k,
  );
}
function driver(x, y, z, r, on) {
  const colors = [
    0x090917,
    0x63627b,
    0x181525,
    on ? 0xffbe55 : 0x575576,
    0x252237,
    0x100e1a,
  ];
  [1, 0.925, 0.86, 0.72, 0.4, 0.32].forEach((a, i) =>
    disc(x, y, z + i * 0.009, r * a, colors[i]),
  );
}
function speaker(x, y, z, w, on = true, rot = 0) {
  const start = pieces.length;
  box(0, 0, -w * 0.4, w, w * 1.52, w * 0.8, 0x121322);
  box(0, 0, 0, w * 0.925, w * 1.44, 0.016, 0x35354a);
  driver(0, -w * 0.205, 0.016, w * 0.392, on);
  driver(0, w * 0.408, 0.016, w * 0.17, false);
  if (on) {
    const tag = x > 0 ? -2 : -1;
    for (let i = -1; i <= 1; i++)
      box(
        w * (0.235 + i * 0.086),
        -w * 0.66,
        0.025,
        w * 0.066,
        w * 0.047,
        0.02,
        cyan,
        tag - (i + 1) * 0.14,
      );
  }
  for (let i = start; i < pieces.length; i++)
    pieces[i].rotateY(rot).translate(x, y, z);
}
// Original pixel backgrounds for windows, projection screens and stage panels.
function panorama(style) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  function rect(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  const night = ["night", "side", "drive"].includes(style);
  for (let i = 0; i < 128; i++)
    rect(
      0,
      i,
      256,
      1,
      (night
        ? ["#080c29", "#161646", "#312968", "#754789", "#db588d", "#ff938a"]
        : [
            "#332171",
            "#673293",
            "#a74593",
            "#dc5491",
            "#fd706c",
            "#ff9261",
            "#ffd075",
          ])[Math.min(night ? 5 : 6, Math.floor(i / 14))],
    );
  for (let i = 0; i < 75; i++)
    rect(256 * random(i), 55 * random(9 + i), 1, 1, "#ffdea3");
  if (!["side", "hills"].includes(style))
    for (let y = -23; y <= 23; y++) {
      let a = Math.floor(Math.sqrt(529 - y * y));
      if (y < 3 || y % 4 !== 0)
        rect(
          128 - a,
          55 + y,
          a * 2,
          1,
          night ? "#ffe9d9" : y > 9 ? "#ffbc5a" : "#ffe899",
        );
    }
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < 256; x++) {
      let h =
        80 +
        layer * 11 +
        Math.sin(x * 0.057 + layer) * 7 +
        Math.sin(x * 0.19 + 2 * layer) * 3 +
        random(x) * 2;
      rect(x, h, 1, 60, ["#a34886", "#5a3373", "#221941"][layer]);
    }
  }
  if (!["hills", "desert", "highway"].includes(style))
    for (let j = 0; j < 52; j++) {
      let x = j * 5,
        h =
          13 +
          Math.floor(random(j + 2) * 57 * Math.min(1, Math.abs(128 - x) / 68)),
        y = 124 - h;
      rect(x, y, 8, h + 5, j % 3 ? "#1a1736" : "#342456");
      rect(x + 7, y, 1, h, "#684398");
      if (j % 4 === 0) {
        rect(x + 3, y - 9, 1, 9, "#211736");
        rect(x + 3, y - 10, 1, 1, "#ff5667");
      }
      for (let a = 1; a < 7; a += 2)
        for (let b = y + 2; b < 123; b += 3)
          if (random(a + b * j) > 0.59)
            rect(x + a, b, 1, 1, j % 2 ? "#ffc873" : "#67cfee");
    }
  if (style === "night" || style === "desert")
    for (let j = 0; j < 30; j++) {
      rect(124 - j * 3, 98 + j, 8 + j * 6, 1, "#17152a");
      if (j % 9 < 5) rect(128, 98 + j, 2, 1, "#ffdc84");
    }
  if (style === "drive" || style === "highway") {
    for (let i = 0; i < 56; i++) {
      const radius = 2 + i * 2.9;
      rect(0, 72 + i, 256, 1, night ? "#382850" : "#9d4342");
      rect(128 - radius, 72 + i, 2 * radius, 1, "#28233d");
      for (let s of sides) {
        rect(128 + s * radius, 72 + i, 2, 1, night ? "#71cbee" : "#ff9b72");
        if (i % 11 < 6)
          rect(128 + s * radius * 0.33, 72 + i, 1 + i * 0.03, 1, "#ffc694");
      }
    }
    for (let j = 1; j < 5; j++)
      for (let s of sides) {
        const offset = 6 * 2 ** j,
          x = 128 + s * offset;
        rect(x, 72 - offset * 0.52, 2, offset * 0.85, "#16152b");
        rect(
          x - (s > 0 ? offset * 0.22 : 0),
          72 - offset * 0.52,
          offset * 0.22,
          2,
          "#ffe0a2",
        );
      }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = tex.minFilter = T.NearestFilter;
  return tex;
}
function panel(x, y, z, w, h, style, rot = 0) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: panorama(style) }),
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = rot;
  scene.add(mesh);
}
function chair(x, y, z, w, c) {
  box(x, y + 0.43 * w, z, w, 0.23 * w, w, c);
  box(x, y + 0.84 * w, z + 0.42 * w, w, 1.03 * w, 0.22 * w, c);
  for (let s of sides)
    box(x + s * w * 0.475, y + 0.39 * w, z, 0.12 * w, 0.77 * w, w, black);
}
function mixSuite(r) {
  panel(0, 1.66, 0.08, 4.7, 2.1, "night");
  box(0, 0.78, 1.85, 3.8, 0.12, 1.06, 0x985e47);
  for (const s of sides) {
    speaker(s * r.span, r.sy, r.sz, 0.52, true, -s * 0.52);
    box(s * r.span, 0.48, 0.87, 0.19, 0.96, 0.2);
    box(s * 0.48, 1.18, 1.39, 0.95, 0.6, 0.07);
    for (let i = 0; i < 32; i++) {
      const u = s * (0.06 + i * 0.027);
      box(
        u,
        1.12,
        1.435,
        0.019,
        0.09 + random(i + s) * 0.32,
        0.01,
        i % 6 ? cyan : pink,
        1,
      );
      box(u, 0.856, 2, 0.014, 0.025, 0.32);
      box(u, 0.88, 1.9 + random(i) * 0.22, 0.024, 0.03, 0.05, ivory);
    }
    for (let i = 0; i < 7; i++) {
      box(s * 2.7, 1.6, 0.5 + i, 0.18, 2.5, 0.83, 0x164653);
      box(s * 2.59, 2.81, 0.5 + i, 0.05, 0.04, 0.84, cyan, 1);
    }
    for (let j = 0; j < 12; j++)
      box(
        s * 1.52,
        1 + j * 0.05,
        1.7,
        0.49,
        0.022,
        0.1,
        j % 3 ? steel : amber,
        1,
      );
    chair(s * 0.85, 0, 6.1, 1, 0x275659);
  }
  for (let j = 0; j < 7; j++) box(0, 2.99, 0.6 + j, 3.6, 0.13, 0.8, 0x25344a);
}
function referenceHall(r, count) {
  const { w, d, h, span, sy, sz, id } = r;
  const church = id === "cathedral",
    industrial = id === "warehouse",
    mono = id === "mono";
  const wood = church ? 0x70412f : 0xb66e46;
  const accent = theme[1];
  const stone = 0x9e91a4;
  const width = mono ? 0.86 : church ? 0.78 : 1.55;
  for (const s of span ? sides : [1]) {
    speaker(
      s * span,
      sy,
      sz,
      width,
      true,
      -s * Math.atan2(span, r.seats[0][2] - sz),
    );
    box(s * span, sy / 2, sz - 0.24, 0.16, sy, 0.18);
  }
  box(0, 0.24, sz / 2, w * 0.64, 0.48, sz, industrial ? black : wood);
  for (let j = 0; j < 9; j++) {
    const z = ((j + 0.5) * d) / 9;
    for (const s of sides) {
      const a = s * w * 0.49;
      box(
        a,
        h * 0.5,
        z,
        0.52,
        h,
        0.62,
        industrial ? steel : church ? stone : wood,
      );
      box(a - s * 0.31, h * 0.6, z, 0.11, h * 0.58, 0.15, accent, 1);
    }
    if (church) {
      for (const s of sides) {
        box(s * 7, 6, z, 1.1, 12, 1.1, stone);
        for (let i = 0; i < 4; i++)
          box(
            s * 7,
            0.16 + i * 0.24,
            z,
            2 - i * 0.23,
            0.26,
            2 - i * 0.23,
            stone,
          );
        for (let i = 0; i < 10; i++) {
          const t = i * 0.1,
            a = 7 * (1 - t * t),
            b = 7 * (1 - (t + 0.1) ** 2);
          add(
            new T.BoxGeometry(
              Math.hypot(a - b, 1.08) + 0.12,
              0.66,
              0.68,
            ).rotateZ(s * Math.atan2(-1.08, a - b)),
            (s * (a + b)) / 2,
            12.54 + 10.8 * t,
            z,
            stone,
          );
        }
        box(s * 7, 4.3, z + 0.68, 0.21, 0.97, 0.22, amber, 1);
      }
    } else {
      box(0, h - 0.6, z, w, 0.44, 0.55, industrial ? steel : wood);
      for (let k = -2; k <= 2; k++)
        box(k * w * 0.17, h - 0.86, z, w * 0.13, 0.09, 0.28, accent, 1);
    }
  }
  if (church) {
    disc(0, 10, 0.12, 5.6, black);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      for (let j = 1; j <= 3; j++)
        disc(
          Math.cos(a) * j * 1.53,
          10 + Math.sin(a) * j * 1.53,
          0.2,
          0.24 * j,
          [pink, cyan, amber, 0x826fff][(i + j) % 4],
          1,
        );
    }
    disc(0, 10, 0.27, 0.87, ivory, 1);
    for (let s of sides)
      for (let i = 0; i < 12; i++) {
        const height = 7 + 6 * Math.abs(Math.cos(i * 0.32));
        box(s * (6 + i * 0.47), height / 2, 0.7, 0.39, height, 0.56, 0xccaa86);
      }
  } else if (industrial) {
    for (let i = 0; i < 23; i++) {
      box(0, 0.7 + i * 0.37, 0.26, 12, 0.34, 0.2, 0x474960);
      for (let s of sides)
        box(
          s * 7,
          0.7 + i * 0.37,
          0.62,
          1.4,
          0.15,
          0.13,
          i % 2 ? black : amber,
          1,
        );
    }
    for (let s of sides) {
      for (let i = 0; i < 6; i++)
        box(s * 5, 4.5, 1.8 + i * 0.35, 0.14, 8, 0.13, i % 2 ? pink : cyan, 1);
      for (let i = 0; i < 4; i++)
        box(s * 3, 0.74, sz + i * 10, 0.11, 0.015, 8, amber, 1);
    }
    for (let i = -2; i <= 2; i++) {
      box(i * 1.3, 0.65, sz - 0.32, 1.29, 1.3, 0.9);
      driver(i * 1.3, 0.65, sz + 0.16, 0.5, false);
    }
  } else {
    for (let i = -32; i <= 32; i++) {
      const height = h * (0.59 + 0.33 * Math.cos(i * 0.16) ** 2);
      box(
        (i * w) / 67,
        height / 2,
        0.4,
        w / 79,
        height,
        0.5,
        i % 2 ? wood : 0x834234,
      );
      box((i * w) / 67, height, 0.44, w / 79, 0.09, 0.54, accent, 1);
    }
    if (mono) panel(0, 4, 0.83, 7, 2.6, "city");
    else
      for (let s of sides)
        for (let k = 0; k < 8; k++) {
          box(s * 14, 5, 4 + k * 5, 2, 0.55, 4.94, wood);
          box(s * 12.98, 5, 4 + k * 5, 0.07, 0.12, 4.94, amber, 1);
        }
  }
  for (let row = 0; row < (d - sz - 3) / 1.65; row++) {
    const z = sz + 2 + row * 1.65;
    for (let i = -Math.floor(w * 0.4); i <= w * 0.4; i++) {
      if (
        Math.abs(i) < 2 ||
        (church && Math.abs(i) > 6) ||
        Math.abs(i) % 10 === 0
      )
        continue;
      if (r.seats.some(([, a, b]) => Math.hypot(i - a, z - b) < 1.25)) continue;
      if (!industrial)
        chair(i, 0, z, 0.84, church ? wood : mono ? 0x244568 : 0x8e2641);
      if (random(row * 73 + i) < count)
        person(
          i,
          industrial ? 1.55 : 1.15,
          z,
          industrial ? 0 : 1,
          row * 73 + i + 40,
        );
    }
  }
}

function studio(mode) {
  box(0, 1.84, 0.37, 3.46, 1.86, 0.46);
  panel(0, 1.84, 0.61, 3.25, 1.67, "city");
  for (let s of sides) {
    box(s * 0.97, 1.84, 0.64, 0.04, 1.68, 0.04);
    box(s * 2.65, 1.6, 0.27, 1.9, 3.2, 0.73, 0x512939);
    for (let j = 0; j < 17; j++)
      box(s * (1.76 + j * 0.11), 1.6, 0.66, 0.065, 3.2, 0.05, 0xb05a39);
    box(s * 1.69, 1.8, 0.67, 0.036, 2.1, 0.04, amber, 1);
    box(s * 2, 1.64, 0.685, 1.16, 1.7, 0.06);
    speaker(s * 2, 1.64, 0.72, 0.95, mode === 1);
    speaker(s, 1.29, 1.66, 0.47, mode === 0, -s * 0.44);
    box(s, 0.47, 1.46, 0.18, 0.94, 0.18);
    for (let j = 0; j < 6; j++) {
      box(s * 3.48, 1.58, 0.72 + j * 1.29, 0.31, 2.24, 1.06, 0x342943);
      box(
        s * 3.29,
        2.78,
        0.72 + j * 1.29,
        0.05,
        0.05,
        1.11,
        j % 2 ? pink : amber,
        1,
      );
    }
    box(s * 1.92, 2.92, 4, 0.065, 0.044, 8, 0xff9659, 1);
    box(s * 1.51, 0.39, 2.1, 0.84, 0.78, 0.85, 0x292639);
  }
  for (let j = 0; j < 7; j++)
    box(0, 3.04, 0.5 + j * 1.13, 3.56, 0.16, 0.95, 0x412d4d);
  speaker(0, 1.12, 1.62, 0.35, mode === 2);
  box(0, 0.78, 2, 4.52, 0.17, 1.29, 0x241d31);
  for (let s of sides) box(s * 2.31, 0.81, 2, 0.12, 0.19, 1.33, 0xac5836);
  for (let i = -22; i <= 22; i++) {
    let x = i * 0.098;
    box(x, 0.88, 2.02, 0.091, 0.024, 1.12, i % 8 ? 0x4c4a60 : 0x716380);
    box(x, 0.901, 2.31, 0.013, 0.01, 0.49);
    box(
      x,
      0.916,
      2.3 + 0.16 * Math.sin(i * i),
      0.065,
      0.03,
      0.095,
      i % 8 ? ivory : pink,
    );
    for (let j = 0; j < 4; j++)
      add(
        new T.CylinderGeometry(0.025, 0.025, 0.052, 6),
        x,
        0.924,
        1.57 + j * 0.121,
        [pink, 0x52badf, amber, black][j],
      );
    box(x, 0.906, 2.026, 0.061, 0.014, 0.049, i % 5 ? cyan : amber, 1);
    if (Math.abs(i) > 2 && Math.abs(i) < 8) {
      box(x, 0.99, 1.58, 0.1, 0.19, 0.07);
      for (let j = 0; j < 3 + random(i + 33) * 5; j++)
        box(
          x,
          0.925 + j * 0.021,
          1.623,
          0.061,
          0.011,
          0.014,
          j > 5 ? amber : 0x53ffb7,
          3 + j,
        );
    }
  }
  for (let i = -1; i <= 1; i++) chair(i * 1.09, 0, 6.85, 1.08, 0x96403f);
  for (let j = 0; j < 38; j++)
    box(
      (j - 19) * 0.17,
      1.87,
      7.8,
      0.153,
      2.24,
      0.15 + random(j) * 0.34,
      0x975139,
    );
}
function home() {
  box(0, 1.56, 0.13, 2.95, 1.7, 0.32);
  panel(0, 1.56, 0.31, 2.78, 1.53, "desert");
  box(0, 0.33, 0.46, 3.21, 0.66, 0.88, 0x633138);
  for (let i = -2; i <= 2; i++) {
    box(i * 0.62, 0.34, 0.92, 0.59, 0.56, 0.05, 0xb56545);
    box(i * 0.62, 0.49, 0.96, 0.16, 0.03, 0.04);
  }
  for (let s of sides) {
    speaker(1.95 * s, 1.07, 0.75, 0.49, true, -s * 0.36);
    box(s * 1.9, 0.35, 0.55, 0.44, 0.7, 0.41, 0x50293b);
    panel(s * 2.89, 1.58, 3, 3.2, 2.16, "side", (-s * Math.PI) / 2);
    for (let i = 0; i < 9; i++)
      box(
        s * 2.75,
        1.47,
        1.17 + i * 0.117,
        0.18,
        2.87,
        0.091,
        i % 2 ? 0xa73a58 : 0x792844,
      );
    box(s * 2.57, 0.82, 1, 0.045, 1.64, 0.045);
    add(
      new T.CylinderGeometry(0.2, 0.34, 0.44, 9),
      s * 2.57,
      1.72,
      1,
      0xffb55e,
      1,
    );
  }
  for (let i = -1; i <= 1; i++) chair(i * 1.08, 0, 4.95, 1.05, 0x427b79);
  box(0, 0.04, 3.3, 4, 0.05, 2.62, 0x922c52);
  box(0, 0.44, 3, 2, 0.08, 0.84, 0xbd6e41);
  for (let s of sides) box(0.86 * s, 0.22, 3, 0.08, 0.44, 0.74, 0x492c30);
}
function vehicle(r) {
  const { w, d, h, span, sy, sz } = r;
  const leather = r.id === "car" ? 0x343451 : 0x805444;
  panel(-0.46, 1.53, -1.4, 6.6, 2.88, r.id === "car" ? "drive" : "highway");
  panel(0, 1.5, d + 0.85, 6, 3, "night", Math.PI);
  box(0, 0.5, 0.4, w, 0.996, 1.12, leather);
  box(0, 0.69, 0.97, w, 0.035, 0.02, theme[1], 1);
  box(0, 0.85, 0.98, 0.46, 0.31, 0.06);
  for (let i = 0; i < 15; i++)
    box(
      (i - 7) * 0.024,
      0.876,
      1.017,
      0.015,
      0.025 + 0.082 * random(i),
      0.01,
      theme[1],
      3 + (i % 5),
    );
  for (let s of sides) {
    panel(s * w, 0.94, d / 2, 8, 3, "side", (-s * Math.PI) / 2);
    for (const [type, width, height, depth] of [
      ["front", span, sy, sz],
      ...r.extra,
    ]) {
      const high = type === "high",
        radius = high ? 0.052 : 0.138;
      const first = pieces.length;
      disc(0, 0, 0, radius, black);
      disc(0, 0, 0.009, radius * 0.92, steel);
      disc(0, 0, 0.017, radius * 0.86, black);
      for (let j = -4; j <= 4; j++)
        box(
          0,
          j * radius * 0.16,
          0.024,
          radius * Math.sqrt(0.66 - (j * 0.16) ** 2) * 2,
          0.009,
          0.006,
          0x444459,
        );
      const channel = (type === "front" ? 0 : high ? 6 : 8) + (s > 0 ? 1 : 0);
      box(
        0,
        -radius * 0.56,
        0.035,
        radius * 0.81,
        0.017,
        0.007,
        type === "front" ? cyan : amber,
        -1 - channel,
      );
      for (let i = first; i < pieces.length; i++)
        pieces[i]
          .rotateY((-s * Math.PI) / 2)
          .translate(s * width, height, depth);
    }
    // A-pillar trim, door lighting and inset dashboard vents.
    box(s * (w / 2 - 0.09), 1.04, 1.09, 0.11, 0.17, 0.16, black);
    for (let i = 0; i < 6; i++)
      box(s * 0.73, 0.82 + i * 0.021, 0.969, 0.24, 0.012, 0.014, black);
    box(s * (w / 2 - 0.13), 0.71, 2.22, 0.014, 0.013, 2.02, theme[1], 1);
    box(s * 0.32, 0.41, 1.45, 0.042, 0.8, 0.83, leather);
    for (let j = 0; j < 2; j++) {
      let z = 1.73 + j * 1.05;
      chair(s * 0.46, 0, z, 0.75, leather);
      box(s * 0.46, 1.16, z + 0.36, 0.43, 0.28, 0.16, leather);
      box(s * (w / 2 - 0.06), 0.46, z, 0.13, 0.92, 1.16, leather);
      box(s * (w / 2 - 0.13), 0.79, z, 0.04, 0.03, 0.35, steel);
    }
    for (let j = 0; j < 3; j++)
      box(s * (w / 2 - 0.06), h / 2, 1 + j * 1.2, 0.11, h, 0.12);
    box(s * w * 0.47, 0.45, 0.5, 0.15, 0.9, 1, leather);
    disc(-0.46 + s * 0.115, 0.935, 1, 0.105, black);
    for (let i = -5; i < 6; i++)
      disc(
        -0.46 + s * 0.115 + Math.sin(i * 0.43) * 0.078,
        0.935 + Math.cos(i * 0.43) * 0.078,
        1.02,
        0.007,
        theme[1],
        1,
      );
    disc(s * 0.17, 0.775, 1.024, 0.027, steel);
  }
  add(new T.TorusGeometry(0.205, 0.023, 6, 20), -0.46, 0.91, 1.29, black);
  box(-0.46, 0.91, 1.29, 0.391, 0.052, 0.044, black);
  box(-0.46, 0.81, 1.29, 0.05, 0.18, 0.044, black);
  disc(-0.46, 0.91, 1.32, 0.082, 0x35354a);
  box(-0.46, 0.91, 1.34, 0.057, 0.013, 0.012, theme[1], 1);
  box(0, h - 0.135, 1, 0.35, 0.1, 0.06);
  panel(0, h - 0.135, 1.035, 0.328, 0.085, "night");
}
function array(x, y, z, scale, n, relay = false) {
  for (let j = 0; j < n; j++) {
    let k = j - (n - 1) / 2,
      curve = Math.max(-k, 0);
    let h = y + k * 0.485 * scale,
      d = z - curve * curve * 0.055 * scale;
    const first = pieces.length;
    box(
      0,
      0,
      -0.4 * scale,
      1.18 * scale,
      0.475 * scale,
      0.82 * scale,
      0x0b0b16,
    );
    box(
      0,
      0,
      0.026 * scale,
      1.11 * scale,
      0.397 * scale,
      0.026 * scale,
      0x333347,
    );
    for (let t of sides)
      disc(t * 0.295 * scale, 0, 0.055 * scale, 0.18 * scale, black);
    box(
      0,
      0,
      0.058 * scale,
      0.094 * scale,
      0.24 * scale,
      0.02,
      cyan,
      -(relay ? 11 : 1) - (x > 0 ? 1 : 0),
    );
    for (let i = first; i < pieces.length; i++)
      pieces[i]
        .rotateX(0.1 + curve * 0.13)
        .rotateY(-Math.sign(x) * 0.28)
        .translate(x, h, d);
  }
}
// Build the bowl in sections so the renderer can cull whole seating blocks.
function arena(r, count) {
  const { w, d, h, span, sy, sz, bowl } = r;
  const sectors = 36,
    rows = 24,
    step = (bowl.outer - bowl.floor) / rows;
  const point = (angle, radius, y) => [
    (Math.sin(angle) * radius * w) / 2,
    y,
    d / 2 + (Math.cos(angle) * radius * d) / 2,
  ];
  const mat = material(r);
  mat.side = T.DoubleSide;
  const delta = (Math.PI * 2) / sectors;
  for (let sector = 0; sector < sectors; sector++) {
    const start = sector * delta;
    const positions = [],
      colors = [],
      motion = [];
    function quad(a, b, c, e, tint, lit = 0, nod) {
      const col = rgb(tint);
      for (let p of [a, b, c, a, c, e]) {
        positions.push(...p);
        colors.push(col.x, col.y, col.z, lit);
        motion.push(...(nod || [0, 0, 0]));
      }
    }
    function strip(rad, y0, y1, color, lit = 0, from = 0, to = 1) {
      const a = start + delta * from,
        b = start + delta * to;
      quad(
        point(a, rad, y0),
        point(b, rad, y0),
        point(b, rad, y1),
        point(a, rad, y1),
        color,
        lit,
      );
    }
    strip(0.992, 0, h, 0x14132b);
    for (let j = 0; j < rows; j++) {
      const radius = bowl.floor + step * j;
      const y = (j * bowl.rise) / rows;
      const tier = Math.floor(j / 8);
      const levelColor = [cyan, pink, 0x9071ff][tier];
      const a = start,
        b = start + delta;
      quad(
        point(a, radius, y),
        point(b, radius, y),
        point(b, radius + step, y),
        point(a, radius + step, y),
        0x24243d,
      );
      strip(radius + step, y, y + 0.76, 0x3c3b64);
      const aisle = sector % 2 === 0 ? 0.12 : 0.015;
      if (aisle > 0.1) strip(radius + step, y, y + 0.087, amber, 1, 0, 0.108);
      if (j % 8 === 0) {
        strip(radius - 0.006, y - 0.6, y + 0.69, black);
        strip(radius - 0.008, y + 0.17, y + 0.52, levelColor, 1, 0.016, 0.987);
        strip(radius - 0.008, y + 0.57, y + 0.64, ivory, 1);
        continue;
      }
      if (j % 8 < 4 && sector % 3 === 0) {
        strip(radius - 0.002, y, y + 1.1, 0x09091a, 0, 0.33, 0.68);
        if (j % 8 === 3)
          strip(radius - 0.004, y + 1, y + 1.16, cyan, 1, 0.39, 0.61);
      }
      const seats = Math.round(13 * radius);
      for (let k = 0; k < seats; k++) {
        const u = aisle + ((1 - aisle) * (k + 0.5)) / seats;
        if (j % 8 < 4 && sector % 3 === 0 && Math.abs(u - 0.5) < 0.2) continue;
        const seed = 10000 * sector + 100 * j + k + 1;
        const seated = random(seed) < count;
        const width = 0.36 / seats;
        const color = seated
          ? [0x211e3c, 0x673261, 0x404276, 0x22588c, 0x16112c][seed % 5]
          : 0x383478;
        strip(
          radius + step * 0.48,
          y + 0.19,
          y + 0.94,
          color,
          0,
          u - width,
          u + width,
        );
        if (!seated) continue;
        const angle = start + u * delta;
        const neck = point(angle, radius + step * 0.44, y + 1.09);
        const phase = [-0.1 - random(seed + 33) * 6.28, neck[1], neck[2]];
        const left = angle - width * delta * 0.54,
          right = angle + width * delta * 0.54;
        quad(
          point(left, radius + step * 0.44, y + 0.91),
          point(right, radius + step * 0.44, y + 0.91),
          point(right, radius + step * 0.44, y + 1.23),
          point(left, radius + step * 0.44, y + 1.23),
          seed % 3 ? 0x1b1024 : 0x9c5e65,
          0,
          phase,
        );
        if (random(seed + 13) > 0.89)
          strip(
            radius + step * 0.31,
            y + 0.78,
            y + 0.91,
            ivory,
            1,
            u - 0.008,
            u + 0.008,
          );
      }
    }
    for (const height of [21, 25, 30]) {
      strip(0.981, height, height + 0.25, 0x434769);
      for (let j = 0; j < 5; j++)
        strip(
          0.964,
          height + 0.3,
          height + 0.7,
          sector % 4 ? cyan : ivory,
          1,
          j * 0.2,
          j * 0.2 + 0.085,
        );
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("paint", new T.Float32BufferAttribute(colors, 4));
    geo.setAttribute("motion", new T.Float32BufferAttribute(motion, 3));
    geo.computeVertexNormals();
    scene.add(new T.Mesh(geo, mat));
  }
  // Roof beams, catwalks and video cube.
  for (let i = -6; i <= 6; i++) {
    const len = 2 * Math.sqrt(1 - (i / 7) ** 2) * 39;
    box(0, 30, 55 + i * 7, len, 1.05, 0.56, steel);
    for (let j = -4; j <= 4; j++)
      box((j * len) / 10, 29.3, 55 + i * 7, 1.6, 0.24, 0.68, ivory, 1);
  }
  for (let s of sides)
    for (let t of sides) box(s * 4.5, 23, 48 + t * 4.5, 0.12, 15, 0.12, steel);
  box(0, 15, 48, 10.8, 6.6, 10.8, black);
  for (let y of [11.9, 18.1]) box(0, y, 48, 11, 0.22, 11, cyan, 1);
  for (let i = 0; i < 4; i++) {
    const rot = (i * Math.PI) / 2;
    panel(
      5.43 * Math.sin(rot),
      15,
      48 + 5.43 * Math.cos(rot),
      10.2,
      5.25,
      "city",
      rot,
    );
  }
  // End stage and flown left/right systems.
  box(0, 0.84, sz - 4, 31, 1.68, 8, black);
  box(0, 1.57, sz + 0.02, 30, 0.1, 0.11, pink, 1);
  box(0, 8, sz - 5, 22, 12, 0.54, black);
  panel(0, 8, sz - 4.7, 21.5, 11.5, "night");
  box(0, 16, sz, 32, 0.48, 0.64, steel);
  for (let s of sides) {
    for (let u of [-0.85, 0.85])
      box(s * span + u, 20, sz - 0.65, 0.12, 21, 0.12, steel);
    array(s * span, sy, sz, 1.7, 11);
    for (let i = 0; i < 5; i++)
      box(
        s * (11.2 + i * 0.75),
        7,
        sz - 3,
        0.34,
        8 + random(i) * 5,
        0.35,
        i % 2 ? pink : cyan,
        1,
      );
    for (let i = 0; i < 3; i++) {
      box(s * (0.85 + i * 1.65), 0.8, sz, 1.58, 1.55, 1.25);
      driver(s * (0.85 + i * 1.65), 0.8, sz + 0.64, 0.62, false);
      box(s * (0.85 + i * 1.65), 1.49, sz + 0.65, 0.6, 0.07, 0.08, pink, -6);
    }
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 2.35;
    box(x, 15.3, sz, 0.64, 0.91, 0.75);
    disc(x, 15.27, sz + 0.4, 0.28, ivory, 1);
    const beam = new T.Mesh(
      new T.ConeGeometry(1.7, 15, 8),
      new T.MeshBasicMaterial({
        color: i % 2 ? pink : cyan,
        transparent: true,
        opacity: 0.145,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    beams.push({ beam, k: i * 0.63, x, y: 15, length: 7.5 });
    beam.rotation.z = -i * 0.63 * 0.19;
    beam.position.set(
      x + Math.sin(beam.rotation.z) * 7.5,
      15 - Math.cos(beam.rotation.z) * 7.5,
      sz + 1,
    );
    scene.add(beam);
  }
  for (let i = 1; i <= count * 590; i++) {
    let x = (random(i * 37) - 0.5) * w * bowl.floor,
      z = sz + 3 + random(i + 17) * 54;
    if (
      Math.hypot((x * 2) / w, (2 * z) / d - 1) > bowl.floor - 0.015 ||
      Math.abs(x) < 1.5 ||
      Math.abs(z - 56) < 1
    )
      continue;
    person(x, 1.45 + random(91 * i) * 0.34, z, 0, i);
  }
}

function venue(r, count) {
  const { w, d, h, span, sy, sz, id } = r;
  const seated = !!r.rise,
    outside = id === "festival",
    stage = span * 1.73,
    large = outside;
  const scale = large ? 1.82 : 1;
  box(0, 0.55, sz * 0.5, stage, 1.1, sz);
  if (outside) {
    for (let j = 0; j < 4; j++)
      panel(
        -85 * Math.sin((j * Math.PI) / 2),
        22,
        38 - 85 * Math.cos((j * Math.PI) / 2),
        171,
        95,
        j ? "hills" : "desert",
        (j * Math.PI) / 2,
      );
  }
  if (id === "cinema") {
    // Perforated screen covers L/C/R and the subwoofer section.
    for (const offset of [-span, 0, span]) speaker(offset, sy, sz, 1.44);
    box(0, 4, sz + 0.39, 13.4, 6.96, 0.14);
    panel(0, 4, sz + 0.475, 13.08, 6.51, "night");
    for (const i of [-1, 0, 1]) {
      for (let j = -2; j <= 2; j++)
        box(
          i * span + j * 0.17,
          0.625,
          sz + 0.62,
          0.135,
          0.064,
          0.03,
          i ? cyan : amber,
          (i === 0 ? -3 : i === 1 ? -2 : -1) - Math.abs(j) * 0.12,
        );
    }
    box(0, 0.39, sz + 0.63, 0.69, 0.05, 0.024, pink, -6);
    for (let j = -10; j <= 10; j++)
      box(j * 0.77, 0.45, sz + 0.43, 0.742, 0.9, 0.32, 0x211323);
    for (const [type, width, height, depth] of r.extra) {
      if (type === "center") continue;
      for (const s of sides) {
        const first = pieces.length;
        box(0, 0, -0.17, 0.72, 0.84, 0.38, black);
        box(0, 0, 0.032, 0.64, 0.76, 0.045, 0x353142);
        for (let i = -5; i <= 5; i++)
          box(0, i * 0.06, 0.06, 0.56, 0.022, 0.01, black);
        // Amber strips face the seating area, including on the rear wall.
        for (let j = -1; j <= 1; j++)
          box(
            j * 0.156,
            -0.34,
            0.073,
            0.124,
            0.058,
            0.021,
            amber,
            (s > 0 ? -5 : -4) - (j + 1) * 0.1,
          );
        for (let i = first; i < pieces.length; i++)
          pieces[i]
            .rotateX(0.26)
            .rotateY(type === "side" ? (-s * Math.PI) / 2 : Math.PI)
            .translate(s * width, height, depth);
      }
    }
    for (const s of sides) {
      for (let j = 0; j < 20; j++)
        box(
          s * (6.78 + j * 0.08),
          4,
          sz + 0.25 + 0.15 * Math.sin(j),
          0.105,
          8,
          0.35,
          j % 2 ? 0x59172e : 0x9e2647,
        );
      for (let i = 0; i < 8; i++) {
        box(s * 8.46, 4, 4 + 3 * i, 0.075, 7.99, 2.8, 0x4b1f3a);
        box(s * 8.39, 3, 5.43 + 3 * i, 0.06, 4, 0.038, 0xff7846, 1);
      }
    }
    for (let i = 0; i < 11; i++)
      box(0, h - 0.19, 4 + i * 2, 15, 0.31, 1.87, 0x20182e);
    box(0, 6.7, d - 0.24, 2.5, 1.02, 0.37);
    disc(0, 6.7, d - 0.48, 0.16, ivory, 1);
  } else if (id === "theatre") {
    for (let j = -20; j <= 20; j++)
      box(
        j * 0.341,
        5,
        0.9 + 0.14 * Math.cos(j),
        0.35,
        9,
        0.35,
        j % 2 ? 0xa71736 : 0x621130,
      );
    for (let j = -5; j <= 5; j++)
      box(
        j * 1.31,
        9.21,
        1.25,
        1.33,
        1.2 + Math.cos(j * 2) * 0.33,
        0.39,
        0xd18c35,
      );
  } else {
    box(0, 1.77, sz * 0.74, stage * 0.32, 1.4, 1.6);
    box(0, 1.81, sz * 0.74 + 0.83, stage * 0.31, 0.07, 0.07, theme[1], 1);
    if (outside) panel(0, 6, 0.55, 16, 8, "side");
    else
      for (let j = -13; j <= 13; j++) {
        let height =
          (1.74 + 1.31 * Math.cos(j * 0.53) + random(j) * 0.9) * scale;
        box(
          j * span * 0.053,
          2.7 + height / 2,
          0.35,
          span * 0.033,
          height,
          0.3,
          j % 3 ? theme[1] : theme[2],
          1,
        );
      }
  }
  if (id !== "cinema")
    for (let j = -1; j <= 1; j++) {
      box(j * 1.31, 0.67, sz - 0.41, 1.29, 1.34, 1.1);
      box(j * 1.31, 1.27, sz + 0.22, 0.46, 0.057, 0.026, pink, -6);
      driver(j * 1.31, 0.67, sz + 0.16, 0.52, false);
    }
  for (let s of sides) {
    if (id === "cinema") continue;
    for (let off of [-0.47, 0.47])
      box(
        s * span + off * scale,
        (sy + h * 0.86) / 2,
        sz - 0.4,
        0.054,
        h * 0.86 - sy,
        0.054,
        steel,
      );
    array(s * span, sy, sz, scale, large ? 7 : 5);
    if (outside) {
      const { width, height, depth } = r.towers;
      box(s * width, 1.5, depth, 0.36, 3, 0.36);
      array(s * width, height, depth, 1, 4, true);
      for (let j = 0; j < 9; j++) {
        box(s * (17 + j * 1.57), 2, 3, 0.07, 4, 0.07);
        box(
          s * (17 + j * 1.57) + 0.38,
          3.54,
          3,
          0.72,
          0.91,
          0.08,
          j % 2 ? pink : cyan,
        );
      }
    }
    if (large) {
      for (let u of [2, 3.3])
        box(s * (span + u), h * 0.43, sz, 0.22, h * 0.86, 0.22, steel);
      for (let i = 0; i < 12; i++)
        box(s * (span + 2.65), i * h * 0.07, sz, 1.42, 0.14, 0.23, steel);
    }
    for (let i = 0; i < 9 && !outside; i++) {
      const z = sz + (i * d) / 9;
      box(s * (w / 2 - 0.24), h / 2, z, 0.49, h, 0.5, steel);
      box(s * (w / 2 - 0.53), h * 0.41, z, 0.08, h * 0.64, 0.22, theme[1], 1);
      if (id === "club" && i % 3 === 1)
        box(s * w * 0.385, h / 2, z, 0.5, h, 0.5);
    }
  }
  for (let i = 0; i < (id === "cinema" ? 0 : outside ? 1 : 6); i++) {
    let z = sz + (i * d) / 6;
    box(0, h * 0.86, z, outside ? 40 : w, 0.46, 0.39);
    for (let k = -4; k <= 4; k++) {
      let x = k * span * 0.23,
        c = k % 2 ? theme[1] : theme[2];
      box(x, h * 0.86 - 0.46, z, 0.56, 0.52, 0.56);
      disc(x, h * 0.86 - 0.46, z + 0.31, 0.206, c, 1);
      if (!seated && i === 0) {
        const beam = new T.Mesh(
          new T.ConeGeometry(1.48 * scale, h * 0.85, 8),
          new T.MeshBasicMaterial({
            color: c,
            transparent: true,
            opacity: 0.18,
            blending: T.AdditiveBlending,
            depthWrite: false,
          }),
        );
        beam.rotation.z = -k * 0.19;
        beam.position.set(
          x + Math.sin(-k * 0.19) * h * 0.425,
          h * 0.86 - 0.46 - Math.cos(-k * 0.19) * h * 0.425,
          z + 0.43,
        );
        beams.push({ beam, k, x, y: h * 0.86 - 0.46, length: h * 0.425 });
        scene.add(beam);
      }
    }
  }
  if (seated) {
    for (let j = 0; j < 12; j++) {
      let z = sz + 3 + (j * (d - sz - 5)) / 12,
        y = j * r.rise;
      box(0, y - 0.1, z, w, 0.2, (d - sz - 5) / 12, 0x28213d);
      for (let s of sides) {
        box(s * 0.96, y + 0.02, z, 0.22, 0.06, 0.5, amber, 1);
        for (let i = 1; i <= 10; i++) {
          let x = s * (0.88 + (i * (w - 3)) / 22);
          chair(x, y, z, 0.82, 0xa9294a);
          if (random(i * 131 + j * 57 + s) < count)
            person(x, y + 1.31, z, 0.86, i + j);
        }
      }
    }
  } else
    for (let i = 0; i < count * (outside ? 860 : 320); i++) {
      const x = (random(i + 47) - 0.5) * w * 0.92,
        z = sz + 1.6 + random(i * 37) * (d - sz - 2);
      if (Math.abs(x) > 1.24) person(x, 1.44 + random(i * 17) * 0.37, z, 0, i);
    }
}
function person(x, y, z, base, i) {
  if (!base) {
    add(
      new T.CircleGeometry(0.36, 8).rotateX(-Math.PI / 2).scale(0.77, 1, 1.4),
      x,
      0.008,
      z,
      0x21172c,
    );
    dancer = [0.1 + random(x + z) * 6.28, y, 0];
  }
  if (base) dancer = [-0.1 - random(x * 11 + z) * 6.28, y, z];
  const col = [0x342057, 0x222141, 0x82324f, 0x245066, 0x24172d][i % 5];
  add(new T.IcosahedronGeometry(0.137), x, y, z, 0x71434c);
  add(
    new T.IcosahedronGeometry(0.142),
    x,
    y + 0.054,
    z + 0.01,
    i % 3 ? black : 0x492b41,
  );
  if (base) dancer = null;
  add(new T.CylinderGeometry(0.217, 0.146, 0.56, 6), x, y - 0.414, z, col);
  if (base === 0)
    for (let side of sides) {
      dancer[2] = 0;
      box(x + side * 0.093, (y - 0.66) / 2, z, 0.149, y - 0.66, 0.17, black);
      const raised = i % 5 === 1;
      dancer[2] = raised ? side : 0;
      add(
        new T.BoxGeometry(0.091, 0.549, 0.117).rotateZ(
          side * (raised ? -0.42 : 0.18),
        ),
        x + side * 0.241,
        y - (raised ? 0.038 : 0.415),
        z,
        col,
      );
    }
  dancer = null;
}
// Render the final camera and music state only once per animation frame.
let dirty = false;
window.lightShow = (enabled, dt, attack, energy, hit, fog, state) => {
  if (!rig) return;
  rig(enabled, dt, attack, energy, hit, fog, state);
  for (const { beam } of beams) beam.visible = !enabled;
  dirty = true;
};
window.flushScene = () => {
  if (!dirty || !scene) return;
  renderer.render(scene, camera);
  dirty = false;
};
window.pulse = (time, hit, energy) => {
  rhythm.set(time, hit, energy);
  for (const { beam, k, x, y, length } of beams) {
    const a = -k * 0.19 + Math.sin(time * 1.41 + k) * 0.14 * energy;
    beam.rotation.z = a;
    beam.position.x = x + Math.sin(a) * length;
    beam.position.y = y - Math.cos(a) * length;
    beam.material.opacity = 0.145 + hit * 0.088;
  }
  dirty = true;
};
window.build = (r, mode, count) => {
  if (scene)
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
  scene = new T.Scene();
  wash.w = 0;
  rig = r.id === "club" ? clubRig(scene, wash, gels, effects) : null;
  pieces = [];
  beams = [];
  theme = themes[r.id];
  scene.background = new T.Color(theme[0]);
  const { w, d, h, id } = r;
  box(
    0,
    -0.085,
    d / 2,
    w,
    0.16,
    d,
    id === "festival" ? 0x97594c : id === "living" ? 0xac654a : 0x34304a,
    2,
  );
  if (id !== "festival") {
    box(0, h + 0.1, d / 2, w, 0.19, d, 0x221b36);
    if (!r.auto) {
      for (let s of sides)
        box(
          s * (w / 2 + 0.1),
          h / 2,
          d / 2,
          0.18,
          h,
          d,
          id === "living" ? 0xb67857 : 0x382947,
        );
      for (let z of [-0.1, d + 0.1])
        box(0, h / 2, z, w, h, 0.18, id === "living" ? 0xbd7655 : 0x291e3c);
    }
  }
  if (id === "studio") studio(mode);
  else if (id === "suite") mixSuite(r);
  else if (r.fullRange || id === "warehouse") referenceHall(r, count);
  else if (id === "living") home();
  else if (r.auto) vehicle(r);
  else if (r.bowl) arena(r, count);
  else venue(r, count);
  // Cull distant sections of the audience outside the camera frustum.
  const chunks = new Map();
  for (const g of pieces) {
    const p = g.attributes.position;
    const key =
      r.h > 4
        ? Math.floor((p.getX(0) * 6) / r.w) +
          ":" +
          Math.floor((p.getZ(0) * 8) / r.d)
        : "room";
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key).push(g);
  }
  const paint = material(r);
  for (const group of chunks.values()) {
    const geometry = mergeGeometries(group);
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius += 0.7;
    scene.add(new T.Mesh(geometry, paint));
  }
  pieces = null;
};
function resize() {
  let { clientWidth: w, clientHeight: h } = canvas;
  const ratio = Math.min(1, 252 / h, 640 / w);
  renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);

  camera.aspect = w / h;
  camera.fov = Math.max(63, Math.min(103, 112 / camera.aspect));
  camera.updateProjectionMatrix();
  if (pose) window.look(...pose);
}
window.look = (x, y, z, yaw, pitch) => {
  pose = [x, y, z, yaw, pitch];
  camera.position.set(x, y, z);
  camera.rotation.set(pitch, -yaw, 0, "YXZ");
  dirty = true;
};
new ResizeObserver(resize).observe(canvas);
resize();
