// The landing mascot is jelly: it dents, ripples and wobbles under a mouse or a finger. The eyes, letters and ticket ride on it.
(() => {
  const face = $('.stage .face'), img = $('.stage .face > img'); if (!face || calm()) return;
  const M = .16, NX = 45, NY = 39, N = NX * NY, cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { premultipliedAlpha: true }) || cv.getContext('webgl', { premultipliedAlpha: true }); if (!gl) return;
  const VS = 'attribute vec2 p,u;attribute vec3 g;varying vec2 v;varying vec3 n;void main(){v=u;n=g;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;varying vec2 v;varying vec3 n;uniform sampler2D t;void main(){if(v.x<0.||v.y<0.||v.x>1.||v.y>1.){gl_FragColor=vec4(0.);return;}vec4 c=texture2D(t,v);
float s=dot(n.xy,vec2(-.62,-.78));float lit=smoothstep(.25,.7,c.g);vec3 q=c.rgb*(1.+clamp(s*.6,-.4,0.)*mix(.35,1.,lit))+vec3(.1,.02,.36)*clamp(s,0.,.8)*lit*c.a;float h=smoothstep(.42,.95,s);q+=vec3(1.)*h*.8*lit*c.a;gl_FragColor=vec4(min(q,vec3(c.a)),c.a);}`;
  const pr = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([k, s]) => { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr); const R = 1260 / 1500, rx = new Float32Array(N), ry = new Float32Array(N), z = new Float32Array(N), vz = new Float32Array(N), x = new Float32Array(N), vx = new Float32Array(N), y = new Float32Array(N), vy = new Float32Array(N), out = new Float32Array(N * 7), idx = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; rx[k] = -M + (1 + 2 * M) * i / (NX - 1); ry[k] = -M + (1 + 2 * M) * j / (NY - 1); if (i < NX - 1 && j < NY - 1) idx.push(k, k + 1, k + NX, k + 1, k + NX + 1, k + NX); }
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  [['p', 2, 0], ['u', 2, 8], ['g', 3, 16]].forEach(([n, s, o]) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 28, o); });
  const hx = (1 + 2 * M) / (NX - 1), hy = (1 + 2 * M) / (NY - 1) * R;

  // Letters ride one by one
  const say = $('.stage .say'), word = say.textContent; say.setAttribute('aria-label', word); say.innerHTML = `<span aria-hidden="true" style="white-space:pre">${[...word].map((c) => `<span class="ch">${esc(c)}</span>`).join('')}</span>`;
  const lip = $('.stage .lip'), tick = $('.stage .tick'), eyes = $$('.stage .eye'); let spots = [], swing = 0, vs = 0, W = 1, H = 1;
  const spin = eyes.map(() => ({ a: 0, v: 0, to: 0, s: 0, vs: 0, hot: false }));
  const size = () => {
    W = face.clientWidth; H = W * R; const d = Math.min(devicePixelRatio || 1, 2); cv.width = W * (1 + 2 * M) * d; cv.height = H * (1 + 2 * M) * d; gl.viewport(0, 0, cv.width, cv.height);
    const mid = (el) => { let a = el.offsetLeft + el.offsetWidth / 2, b = el.offsetTop + el.offsetHeight / 2, p = el.offsetParent; while (p && p !== face) { a += p.offsetLeft; b += p.offsetTop; p = p.offsetParent; } return [a / W, b / H]; };
    spots = [...eyes, ...$$('.ch', say)].map((el) => [el, ...mid(el)]);
  };
  const at = (a, u, v) => { const i = Math.max(0, Math.min(NX - 2, (u + M) / (1 + 2 * M) * (NX - 1))), j = Math.max(0, Math.min(NY - 2, (v + M) / (1 + 2 * M) * (NY - 1))), i0 = i | 0, j0 = j | 0, f = i - i0, g = j - j0, k = j0 * NX + i0; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + NX] * (1 - f) + a[k + NX + 1] * f) * g; };

  let P = null, anchor = null, on = false, seen = true, ready = false, last = 0, quiet = 0;
  const poke = (u, v, f) => { for (let k = 0; k < N; k++) { const a = rx[k] - u, b = (ry[k] - v) * R, d = a * a + b * b, e = Math.exp(-d / .011), w = Math.exp(-d / .05), l = Math.sqrt(d) + .02; vz[k] -= f * 1.5 * e; vx[k] += a / l * w * f * .5; vy[k] += b / l * w * f * .5; } wake(); };
  function step(dt) {
    let px = 0, py = 0; if (P) { if (!anchor) anchor = { x: P.x, y: P.y }; const m = 1 - Math.exp(-dt * 5.5); anchor.x += (P.x - anchor.x) * m; anchor.y += (P.y - anchor.y) * m; px = P.x - anchor.x; py = (P.y - anchor.y) * R; const l = Math.hypot(px, py), c = l > .072 ? .072 / l : 1; px *= c; py *= c; }
    const i2 = 1 / (hx * hx), j2 = 1 / (hy * hy);
    for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; let fz = .16 * ((z[k - 1] + z[k + 1] - 2 * z[k]) * i2 + (z[k - NX] + z[k + NX] - 2 * z[k]) * j2) - 62 * z[k] - 5.2 * vz[k];
      let fx = .1 * ((x[k - 1] + x[k + 1] - 2 * x[k]) * i2 + (x[k - NX] + x[k + NX] - 2 * x[k]) * j2) - 85 * x[k] - 5.6 * vx[k], fy = .1 * ((y[k - 1] + y[k + 1] - 2 * y[k]) * i2 + (y[k - NX] + y[k + NX] - 2 * y[k]) * j2) - 85 * y[k] - 5.6 * vy[k];
      if (P) { const a = rx[k] - P.x, b = (ry[k] - P.y) * R, d = a * a + b * b; if (d < .3) { const e = Math.exp(-d / .0085) * P.on, w = Math.exp(-d / .045) * P.on; fz += (-.1 - z[k]) * 260 * e; fx += (px - x[k]) * 300 * w; fy += (py - y[k]) * 300 * w; } }
      vz[k] += fz * dt; vx[k] += fx * dt; vy[k] += fy * dt; }
    for (let k = 0; k < N; k++) { z[k] += vz[k] * dt; x[k] += vx[k] * dt; y[k] += vy[k] * dt; }
    if (P) P.on = Math.min(1, P.on + dt * 5);
  }
  function paint() {
    let e = 0;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, a = (z[k + (i < NX - 1 ? 1 : 0)] - z[k - (i ? 1 : 0)]) / (2 * hx), b = (z[k + (j < NY - 1 ? NX : 0)] - z[k - (j ? NX : 0)]) / (2 * hy), o = k * 7, u = rx[k] + x[k] + a * .016, v = ry[k] + (y[k] + b * .016) / R;
      out[o] = (u + M) / (1 + 2 * M) * 2 - 1; out[o + 1] = 1 - (v + M) / (1 + 2 * M) * 2; out[o + 2] = rx[k]; out[o + 3] = ry[k]; out[o + 4] = a; out[o + 5] = b; out[o + 6] = z[k]; e += Math.abs(vx[k]) + Math.abs(vy[k]) + Math.abs(vz[k]) + Math.abs(z[k]) + Math.abs(x[k]) + Math.abs(y[k]); }
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    spots.forEach(([el, u, v], i) => { const dz = at(z, u, v), dx = at(x, u, v) * W, dy = at(y, u, v) * W; el.style.translate = `${dx.toFixed(2)}px ${dy.toFixed(2)}px`; const s = spin[i], q = 1 + dz * 1.6; if (s) { el.style.rotate = s.a.toFixed(1) + 'deg'; el.style.scale = Math.max(.6, q + s.s).toFixed(3); } else { el.style.scale = q.toFixed(3); el.style.rotate = ((at(y, u + .03, v) - at(y, u - .03, v)) * 700).toFixed(2) + 'deg'; } });
    lip.style.translate = `${(at(x, .5, .63) * W).toFixed(2)}px ${(at(y, .5, .63) * W).toFixed(2)}px`; tick.style.rotate = swing.toFixed(2) + 'deg'; return e / N;
  }
  function tickf(now) {
    if (!on) return; const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; const n = Math.max(1, Math.ceil(dt / .0067)); for (let i = 0; i < n; i++) step(dt / n);
    const lean = at(vx, .5, .75) * 14; vs += ((-lean - swing) * 60 - vs * 5) * dt; swing = Math.max(-4, Math.min(4, swing + vs * dt));
    // Touch an eye and it spins and pops
    let busy = Math.abs(vs) + Math.abs(swing) > .02; spin.forEach((s, i) => { const o = spots[i]; if (!o) return; const near = P && Math.hypot(P.x - o[1], (P.y - o[2]) * R) < .085; if (near && !s.hot) { s.to += 180; s.vs += 5; } s.hot = !!near; s.v += ((s.to - s.a) * 95 - s.v * 9) * dt; s.a += s.v * dt; s.vs += (-s.s * 190 - s.vs * 9) * dt; s.s += s.vs * dt; if (Math.abs(s.to - s.a) + Math.abs(s.v) > .1 || Math.abs(s.vs) > .01) busy = true; });
    const e = paint(); quiet = !P && !busy && e < .0006 ? quiet + 1 : 0; if (quiet > 20 || !seen) { on = false; return; } requestAnimationFrame(tickf);
  }
  function wake() { if (on || !seen || !ready) return; on = true; quiet = 0; last = performance.now(); requestAnimationFrame(tickf); }
  const move = (cx, cy) => { const b = face.getBoundingClientRect(), u = (cx - b.left) / b.width, v = (cy - b.top) / (b.width * R); if (u < -.04 || u > 1.04 || v < -.04 || v > 1.04) { P = null; anchor = null; return; } if (P) { P.x = u; P.y = v; } else P = { x: u, y: v, on: 0 }; wake(); return [u, v]; };
  let hand = 0; const gone = () => { P = null; anchor = null; };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); }, { passive: true }); document.documentElement.addEventListener('pointerleave', gone);
  // Fingers: keeps going even while the page scrolls under the finger
  const finger = (e) => { hand = Date.now(); const t = e.touches[0]; if (t) return move(t.clientX, t.clientY); }; addEventListener('touchmove', finger, { passive: true }); ['touchend', 'touchcancel'].forEach((n) => addEventListener(n, () => { hand = Date.now(); gone(); }, { passive: true }));
  addEventListener('touchstart', (e) => { const p = finger(e); if (p) poke(p[0], p[1], 1); }, { passive: true });
  face.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; const p = move(e.clientX, e.clientY); if (p) poke(p[0], p[1], 1.25); });
  // Scrolling makes it wobble, and on phones it gets a little poke now and then so people know it is squishy
  let sy = scrollY; addEventListener('scroll', () => { const d = Math.max(-60, Math.min(60, scrollY - sy)); sy = scrollY; if (!ready || !seen) return; for (let k = 0; k < N; k++) vy[k] -= d * .0016 * (.35 + ry[k]); wake(); }, { passive: true });
  let turn = 0; if (matchMedia('(hover: none)').matches) setInterval(() => { if (!seen || document.hidden || Date.now() - hand < 3500) return; const s = [[.2, .55], [.8, .3], [.5, .12], [.83, .62], [.34, .3]][turn++ % 5]; poke(s[0], s[1], .75); }, 2600);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(face);
  const start = () => {
    const mp = !!window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext; gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((w) => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (mp) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mp ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    cv.className = 'jelly'; cv.setAttribute('aria-hidden', 'true'); img.after(cv); size(); paint(); img.style.opacity = 0; ready = true; poke(.5, .8, .9);
    new ResizeObserver(() => { size(); paint(); }).observe(face); document.fonts?.ready.then(() => { size(); });
  };
  cv.addEventListener('webglcontextlost', () => { ready = on = false; seen = false; cv.remove(); img.style.opacity = ''; });
  img.decode().then(start, () => {});
})();
