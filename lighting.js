import * as T from "three";

// A short repeating cue sheet. Changes land on eight-beat boundaries.
// Each look specifies movement, two gel colors and beam spread.
const cues = [
  ["fan", 0x27ecff, 0x964aff, 0.42],
  ["cross", 0xff287e, 0x673aff, 0.23],
  ["sweep", 0xff833e, 0xff215e, 0.28],
  ["canopy", 0x344cff, 0x27ffd4, 0.13],
  ["cross", 0x52ffec, 0xff3bb3, 0.58],
  ["chase", 0xff376d, 0xffb637, 0.22],
  ["sweep", 0x8d52ff, 0x1af6ff, 0.34],
  ["canopy", 0x8832ff, 0xff3191, 0.14],
];

function softMap(smoke) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const g = canvas.getContext("2d");
  function puff(x, y, r, alpha) {
    const gradient = g.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, "rgba(255,255,255," + alpha + ")");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 96, 96);
  }
  if (smoke) {
    for (let i = 0; i < 48; i++) {
      const a = i * 2.4,
        r = 29 * Math.sqrt(i / 48);
      puff(48 + r * Math.cos(a), 48 + r * Math.sin(a), 17 - i * 0.15, 0.35);
    }
  } else {
    puff(48, 48, 48, 0.65);
    puff(48, 48, 16, 1);
  }
  return new T.CanvasTexture(canvas);
}
export function clubRig(scene, wash, colors) {
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  const glow = softMap(false),
    cloud = softMap(true);
  function sprite(map) {
    const item = new T.Sprite(
      new T.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    group.add(item);
    return item;
  }
  const haze = Array.from({ length: 24 }, () => sprite(cloud));
  const down = new T.Vector3(0, -1, 0),
    dir = new T.Vector3();
  const shafts = new T.CylinderGeometry(0.065, 1, 1, 12, 1, true).translate(
    0,
    -0.5,
    0,
  );
  const floor = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const heads = [];
  for (let row = 0; row < 5; row++)
    for (let k = -4; k <= 4; k += row ? 4 : 1) {
      const beam = new T.Mesh(
        shafts,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          uniforms: { gel: { value: new T.Color() }, power: { value: 0 } },
          vertexShader: `varying float height;void main(){height=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `varying float height;uniform vec3 gel;uniform float power;
 void main(){gl_FragColor=vec4(gel,power*(.22+.78*height*height));}`,
        }),
      );
      beam.position.set(k * 1.288, 5.56, 3.32 + row * 4.5);
      const lens = sprite(glow);
      lens.position.copy(beam.position);
      lens.position.z += 0.08;
      const pool = new T.Mesh(
        floor,
        new T.MeshBasicMaterial({
          map: glow,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      group.add(beam, pool);
      heads.push({
        beam,
        lens,
        pool,
        k,
        row,
        target: new T.Vector3(k, 0, 7 + row * 4),
      });
    }
  const goal = new T.Color();
  let beat = 0,
    period = 0.5,
    now = 0,
    last = -1,
    baseline = 0,
    burst = -20,
    phrase = -1;
  return function run(enabled, dt, attack, energy, hit, fog) {
    group.visible = enabled;
    if (!enabled) {
      wash.w = 0;
      return;
    }
    now += dt;
    // Follow kick timing without snapping fixtures on syncopated hits.
    if (attack) {
      let interval = now - last;
      if (last >= 0 && interval > 0.26 && interval < 1.6) {
        if (interval > 0.8) interval /= 2;
        if (interval < 0.33) interval *= 2;
        period += 0.22 * (interval - period);
        beat += 0.16 * (Math.round(beat) - beat);
      }
      last = now;
    }
    beat += dt / period;
    baseline += (energy - baseline) * (1 - Math.exp(-dt * 0.65));
    const drive = T.MathUtils.smoothstep(
      energy,
      0.05,
      Math.max(0.4, baseline * 1.22),
    );
    const section = Math.floor(beat / 8);
    const [look, a, b, width] = cues[section % cues.length];
    const fade = 1 - Math.exp(-dt * 3);
    colors[0].lerp(goal.setHex(a), fade);
    colors[1].lerp(goal.setHex(b), fade);
    const phase = (beat * Math.PI) / 4;
    const lift = look === "canopy" ? 0.58 : 1;
    if (section !== phrase) {
      phrase = section;
      if (section % 4 === 0 && now - burst > 13 && drive > 0.25 && fog)
        burst = now;
    }
    if (
      fog &&
      now - burst > 13 &&
      (burst < 0 || (attack && energy > baseline * 1.25)) &&
      drive > 0.7
    )
      burst = now;
    if (!fog) burst = -20;
    const intensity = (0.18 + 0.65 * drive + 0.17 * hit) * lift;
    wash.set(phase, intensity, hit, 1);
    for (const { beam, lens, pool, k, row, target } of heads) {
      const u = k / 4;
      const swing = Math.sin(phase + row * 0.63);
      const wave = Math.cos(phase * 2 + u * Math.PI + row);
      let x = u * 7,
        z = 7 + row * 4 + wave * 2;
      if (look === "cross") x = -u * 6 + swing * 2;
      else if (look === "sweep") x = u * 2 + swing * 6;
      else if (look === "canopy") {
        x = u * 8;
        z = 22 + wave * 3;
      } else if (look === "chase") {
        x = u * 5 + wave * 3;
        z += 3 * swing;
      } else x *= 0.58 + 0.42 * swing;
      if (row) z = beam.position.z + 3 * swing;
      target.lerp(dir.set(x, 0.03, z), 1 - Math.exp(-dt * (1.9 + drive * 2)));
      dir.subVectors(target, beam.position);
      const radius =
        beam.scale.x + (width * (row ? 2 : 1) + 0.08 - beam.scale.x) * fade;
      beam.scale.set(radius, dir.length(), radius);
      beam.quaternion.setFromUnitVectors(down, dir.normalize());
      const power =
        intensity *
        (row ? 0.55 : 1) *
        (look === "chase"
          ? 0.18 + 0.82 * (0.5 + 0.5 * wave) ** 3
          : 0.82 + 0.18 * wave);
      const color = colors[(Math.abs(k) + row) % 2];
      beam.material.uniforms.gel.value.copy(color);
      beam.material.uniforms.power.value = power * 0.78;
      lens.material.color.copy(color);
      lens.material.opacity = power;
      lens.scale.setScalar(1 + power * 1.25);
      pool.material.color.copy(color);
      pool.material.opacity = power * 0.9;
      pool.scale.set(radius * 5, 1, radius * 6);
      pool.position.copy(target);
    }
    for (let i = 0; i < haze.length; i++) {
      const p = haze[i],
        side = i % 2 ? 1 : -1;
      const age = now - burst - (i >> 1) * 0.12;
      p.visible = age > 0 && age < 6;
      if (!p.visible) continue;
      const travel = 1 - Math.exp(-age * 0.85);
      p.position.set(
        side * (3.7 - travel * 1.6 + Math.sin(i * 8 + age) * travel),
        1 + age * 0.47 + travel * Math.sin(i) * 0.65,
        3.15 + travel * 3 + age * 0.42,
      );
      p.scale.setScalar(0.3 + travel * 2 + age * 0.84);
      p.material.rotation = i + age * 0.25;
      p.material.color.copy(colors[i % 2]).lerp(goal.setHex(0xbbbbee), 0.33);
      p.material.opacity = Math.min(1, age * 3) * (1 - age / 6) ** 2 * 0.19;
    }
  };
}
