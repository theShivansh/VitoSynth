import React, { useEffect, useRef, useState } from 'react';

export interface StreamState {
  glucose: number; // mg/dL
  insulin: number; // µIU/mL
  energy: number; // 0–100
}

/*
 * A vessel seen side-on. Every particle is stateless — its position is a pure
 * function of its seed and time — so thousands of them cost one draw call.
 *   plasma-straw dots = glucose (density follows mg/dL)
 *   cobalt dots       = insulin (density follows µIU/mL)
 *   red discs         = red cells (constant; their speed follows energy)
 * The wall pulses at a resting heart rate and turns warmer as glucose climbs.
 */

const VESSEL_VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const VESSEL_FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime, uGlu, uPulse;
out vec4 o;
float wall(float x, float t){ return 0.30 + 0.025 * sin(x * 3.1 + t * 0.6) + 0.012 * sin(x * 7.3 - t) + uPulse * 0.018; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; float aspect = uRes.x / uRes.y;
  float x = uv.x * aspect; float y = uv.y - 0.5;
  float w = wall(x, uTime);
  float d = abs(y) - w;
  vec3 inside = mix(vec3(0.20, 0.05, 0.09), vec3(0.34, 0.10, 0.10), uGlu);
  vec3 col = vec3(0.0);
  float a = 0.0;
  float body = smoothstep(0.0, -0.02, d);
  col += inside * body * (0.55 + 0.45 * (1.0 - abs(y) / max(w, 0.01)));
  a += body * 0.9;
  float edge = exp(-pow(d / 0.006, 2.0));
  vec3 wallCol = mix(vec3(0.95, 0.85, 0.54), vec3(1.0, 0.30, 0.37), uGlu);
  col += wallCol * edge * 0.8; a = max(a, edge * 0.8);
  float halo = exp(-pow(max(d, 0.0) / 0.05, 2.0)) * 0.18;
  col += wallCol * halo; a = max(a, halo);
  o = vec4(col, a);
}`;

const PART_VS = `#version 300 es
in vec4 seed; // x, y, speed, kind-threshold
uniform vec2 uRes; uniform float uTime, uGlu, uIns, uEnergy, uPulse, uDpr, uScale;
out float vKind; out float vAlpha;
float wall(float x, float t){ return 0.30 + 0.025 * sin(x * 3.1 + t * 0.6) + 0.012 * sin(x * 7.3 - t) + uPulse * 0.018; }
void main(){
  float aspect = uRes.x / uRes.y;
  float kind = seed.w < 0.18 ? 0.0 : (seed.w < 0.30 ? 2.0 : 1.0); // 0 red cell, 1 glucose, 2 insulin
  float speed = (0.03 + 0.05 * seed.z) * (0.45 + uEnergy);
  if (kind == 0.0) speed *= 0.8;
  float xs = fract(seed.x + uTime * speed / aspect);
  float x = xs * aspect;
  float w = wall(x, uTime) - 0.02;
  float lane = (seed.y * 2.0 - 1.0);
  float y = lane * w * (0.96 - 0.12 * lane * lane) + 0.01 * sin(uTime * (1.0 + seed.z) + seed.x * 40.0);
  gl_Position = vec4(xs * 2.0 - 1.0, y * 2.0, 0.0, 1.0);
  // Density: hide particles above the level for their kind.
  float rank = fract(seed.w * 7.31 + seed.z * 3.7);
  float show = 1.0;
  if (kind == 1.0) show = step(rank, uGlu);
  if (kind == 2.0) show = step(rank, uIns);
  float size = kind == 0.0 ? 9.0 : (kind == 1.0 ? 3.2 : 4.2);
  gl_PointSize = size * uDpr * uScale * show;
  vKind = kind;
  vAlpha = show * (0.55 + 0.45 * (1.0 - abs(lane)));
}`;

const PART_FS = `#version 300 es
precision highp float;
in float vKind; in float vAlpha;
out vec4 o;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r = length(c);
  if (r > 1.0) discard;
  vec3 col; float a;
  if (vKind == 0.0) { // biconcave red cell: dimmer centre
    col = vec3(0.86, 0.22, 0.27); a = smoothstep(1.0, 0.85, r) * (0.55 + 0.45 * smoothstep(0.2, 0.75, r));
  } else if (vKind == 1.0) { col = vec3(0.95, 0.85, 0.54); a = smoothstep(1.0, 0.5, r); }
  else { col = vec3(0.56, 0.64, 1.0); a = smoothstep(1.0, 0.4, r); }
  a *= vAlpha;
  o = vec4(col * a, a);
}`;

const N = 2600;

export const Bloodstream: React.FC<{ state: StreamState; className?: string; label?: string }> = ({ state, className, label }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(state);
  const [fallback, setFallback] = useState(false);
  target.current = state;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: true });
    if (!gl) { setFallback(true); return; }
    const vessel = program(gl, VESSEL_VS, VESSEL_FS);
    const parts = program(gl, PART_VS, PART_FS);
    if (!vessel || !parts) { setFallback(true); return; }

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const seeds = new Float32Array(N * 4);
    let s = 1234567;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
    const seedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const uv = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cur = { g: 0, i: 0, e: 0.6 };
    let raf = 0, visible = true, dpr = 1;
    const t0 = performance.now();

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } });
    io.observe(canvas);

    const norm = () => ({
      g: Math.min(1, Math.max(0.06, (target.current.glucose - 70) / 150)),
      i: Math.min(1, Math.max(0.02, target.current.insulin / 90)),
      e: Math.min(1, Math.max(0, target.current.energy / 100)),
    });

    function loop(now: number) {
      if (!visible || document.hidden) return;
      const t = reduce ? 0 : (now - t0) / 1000;
      const n = norm();
      const k = reduce ? 1 : 0.06;
      cur.g += (n.g - cur.g) * k; cur.i += (n.i - cur.i) * k; cur.e += (n.e - cur.e) * k;
      const pulse = reduce ? 0 : Math.pow(Math.max(0, Math.sin(t * 7.3)), 12); // ~70 bpm

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(vessel);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      const pl = gl.getAttribLocation(vessel, 'p');
      gl.enableVertexAttribArray(pl);
      gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uv(vessel, 'uRes'), canvas.width, canvas.height);
      gl.uniform1f(uv(vessel, 'uTime'), t);
      gl.uniform1f(uv(vessel, 'uGlu'), cur.g);
      gl.uniform1f(uv(vessel, 'uPulse'), pulse);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(pl);

      gl.useProgram(parts);
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
      const sl = gl.getAttribLocation(parts, 'seed');
      gl.enableVertexAttribArray(sl);
      gl.vertexAttribPointer(sl, 4, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uv(parts, 'uRes'), canvas.width, canvas.height);
      gl.uniform1f(uv(parts, 'uTime'), t);
      gl.uniform1f(uv(parts, 'uGlu'), cur.g);
      gl.uniform1f(uv(parts, 'uIns'), cur.i);
      gl.uniform1f(uv(parts, 'uEnergy'), cur.e);
      gl.uniform1f(uv(parts, 'uPulse'), pulse);
      gl.uniform1f(uv(parts, 'uDpr'), dpr);
      // Small canvases (the dashboard band) get proportionally smaller cells.
      gl.uniform1f(uv(parts, 'uScale'), Math.min(1, Math.max(0.4, canvas.height / dpr / 700)));
      gl.drawArrays(gl.POINTS, 0, N);
      gl.disableVertexAttribArray(sl);

      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    const onVis = () => { if (!document.hidden) { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      gl.deleteProgram(vessel); gl.deleteProgram(parts); gl.deleteBuffer(quad); gl.deleteBuffer(seedBuf);
    };
  }, []);

  if (fallback) {
    const g = Math.min(1, Math.max(0, (state.glucose - 70) / 150));
    return (
      <div role="img" aria-label={label} className={className}
        style={{ background: `linear-gradient(180deg, transparent 20%, rgba(${Math.round(80 + g * 120)},30,40,0.6) 35% 65%, transparent 80%)` }} />
    );
  }
  return <canvas ref={ref} role="img" aria-label={label} className={className} style={{ width: '100%', height: '100%', display: 'block' }} />;
};

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[bloodstream]', gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return null;
  const p = gl.createProgram()!;
  gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}
