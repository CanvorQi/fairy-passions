// WebGL2 renderer: shadow map, multisampled HDR scene, bloom and final grade. No libraries.
import { SHADERS } from './shaders.js';
import { FACE, EXPRESSIONS } from './face.js';
import { lookAt, mul, ortho, scale } from './math.js';

export const SHADOW_REACH = 42;

export class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.canvas = canvas;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    this.programs = {};
    this.empty = gl.createVertexArray();
    this.textures = {};
    this.frame = {}; // uniforms shared by every program
    this.shadowSize = 0; this.size = '';
    gl.enable(gl.CULL_FACE);
  }

  // Programs are compiled on first use; `variant` adds a #define
  use(name, variant = '') {
    const gl = this.gl, key = name + variant;
    let p = this.programs[key];
    if (!p) {
      const id = gl.createProgram();
      [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((type, i) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, variant ? SHADERS[name][i].replace('#version 300 es\n', `#version 300 es\n#define ${variant}\n`) : SHADERS[name][i]);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${key}: ${gl.getShaderInfoLog(s)}`);
        gl.attachShader(id, s);
      });
      gl.linkProgram(id);
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(`${key}: ${gl.getProgramInfoLog(id)}`);
      p = this.programs[key] = { id, u: {} };
      let unit = 0;
      for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
        const { name: n, type } = gl.getActiveUniform(id, i), at = gl.getUniformLocation(id, n);
        p.u[n.replace('[0]', '')] = { at, type, unit: [gl.SAMPLER_2D, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY].includes(type) ? unit++ : -1 };
      }
    }
    gl.useProgram(p.id);
    this.now = p;
    this.set(this.frame);
    return p;
  }

  set(values) {
    const gl = this.gl;
    for (const n in values) {
      const u = this.now.u[n], v = values[n];
      if (!u || v == null) continue;
      if (u.unit >= 0) {
        gl.activeTexture(gl.TEXTURE0 + u.unit);
        gl.bindTexture(u.type === gl.SAMPLER_2D_ARRAY ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, v);
        gl.uniform1i(u.at, u.unit);
      } else if (u.type === gl.FLOAT) gl.uniform1f(u.at, v);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.at, v);
      else if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.at, false, v);
    }
  }

  // layout: sizes of attributes 0, 1, 2...; instances add attributes 6 and 7
  mesh({ data, layout, index, instances, each = [4, 4] }) {
    const gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const attach = (sizes, first, divisor) => {
      const stride = sizes.reduce((a, b) => a + b, 0) * 4;
      let off = 0;
      sizes.forEach((n, i) => {
        if (n) { gl.enableVertexAttribArray(first + i); gl.vertexAttribPointer(first + i, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(first + i, divisor); }
        off += n * 4;
      });
      return stride / 4;
    };
    const buffer = (target, d, usage) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, d, usage); return b; };
    buffer(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const stride = attach(layout, 0, 0), m = { vao, count: index ? index.length : data.length / stride, indexed: !!index, copies: 0 };
    if (instances) {
      m.buffer = buffer(gl.ARRAY_BUFFER, new Float32Array(instances), gl.DYNAMIC_DRAW);
      m.each = attach(each, 6, 1); m.copies = instances.length / m.each;
    }
    if (index) buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return m;
  }
  fill(mesh, instances) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instances), gl.DYNAMIC_DRAW);
    mesh.copies = instances.length / mesh.each;
  }
  draw(m, first = 0, count = m.count, copies = m.copies) {
    const gl = this.gl;
    if (m.buffer && !copies) return;
    gl.bindVertexArray(m.vao);
    if (m.buffer) { if (m.indexed) gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4, copies); else gl.drawArraysInstanced(gl.TRIANGLES, first, count, copies); }
    else if (m.indexed) gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4); else gl.drawArrays(gl.TRIANGLES, first, count);
  }

  texture(w, h, data, { type = 'rgba', repeat = false, mips = false } = {}) {
    const gl = this.gl, t = gl.createTexture(), wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (type === 'height') gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, h, 0, gl.RED, gl.FLOAT, data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    const near = type === 'height';
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  faces(data) {
    const gl = this.gl, t = gl.createTexture(), T = gl.TEXTURE_2D_ARRAY;
    gl.bindTexture(T, t);
    gl.texImage3D(T, 0, gl.RGBA8, FACE, FACE, EXPRESSIONS.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.generateMipmap(T);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const a = gl.getExtension('EXT_texture_filter_anisotropic');
    if (a) gl.texParameterf(T, a.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }

  target(w, h, samples = 0, depth = false) {
    const gl = this.gl, fbo = gl.createFramebuffer(), format = this.hdr ? gl.RGBA16F : gl.RGBA8, out = { fbo, w, h, parts: [] };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    if (samples) {
      const c = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
      out.parts.push(() => gl.deleteRenderbuffer(c));
    } else {
      const t = out.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, gl.RGBA, this.hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      out.parts.push(() => gl.deleteTexture(t));
    }
    if (depth) {
      const d = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, d);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      out.parts.push(() => gl.deleteRenderbuffer(d));
    }
    out.parts.push(() => gl.deleteFramebuffer(fbo));
    return out;
  }

  resize(w, h, samples, shadow) {
    const gl = this.gl, key = [w, h, samples].join();
    if (key !== this.size) {
      this.size = key;
      for (const t of Object.values(this.targets || {})) t.parts.forEach(f => f());
      const max = Math.max(...gl.getInternalformatParameter(gl.RENDERBUFFER, this.hdr ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES), 0), half = k => [Math.max(1, w >> k), Math.max(1, h >> k)];
      this.canvas.width = w; this.canvas.height = h;
      this.targets = { scene: this.target(w, h, Math.min(samples, max), true), flat: this.target(w, h), a: this.target(...half(2)), b: this.target(...half(2)), c: this.target(...half(4)), d: this.target(...half(4)) };
    }
    if (shadow !== this.shadowSize) {
      if (this.shadowTex) { gl.deleteTexture(this.shadowTex); gl.deleteFramebuffer(this.shadowFbo); }
      this.shadowSize = shadow;
      const t = this.shadowTex = this.frame.uShadow = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, shadow, shadow, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.shadowFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    }
  }

  shadows(centre, sun, paint) {
    const gl = this.gl, n = this.shadowSize, view = lookAt(scale(sun, 90), [0, 0, 0], Math.abs(sun[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]);
    // Snap to whole texels so that shadow edges do not crawl
    const step = SHADOW_REACH * 2 / n, x = view[0] * centre[0] + view[4] * centre[1] + view[8] * centre[2], y = view[1] * centre[0] + view[5] * centre[1] + view[9] * centre[2], z = view[2] * centre[0] + view[6] * centre[1] + view[10] * centre[2];
    view[12] -= Math.round(x / step) * step; view[13] -= Math.round(y / step) * step; view[14] -= z;
    const m = mul(ortho(SHADOW_REACH, 1, 200), view);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
    gl.viewport(0, 0, n, n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    Object.assign(this.frame, { uView: m, uShadow: null });
    paint();
    gl.disable(gl.POLYGON_OFFSET_FILL);
    Object.assign(this.frame, { uShadowM: m, uShadow: this.shadowTex });
  }

  begin() {
    const gl = this.gl, { scene } = this.targets;
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo);
    gl.viewport(0, 0, scene.w, scene.h);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  blend(mode) { // 'none', 'alpha' or 'add'
    const gl = this.gl;
    if (mode === 'none') { gl.disable(gl.BLEND); gl.depthMask(true); return; }
    gl.enable(gl.BLEND); gl.depthMask(false);
    gl.blendFunc(mode === 'add' ? gl.ONE : gl.SRC_ALPHA, mode === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
  }
  cull(side) { const gl = this.gl; if (!side) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(side === 'front' ? gl.FRONT : gl.BACK); } }

  // Pushes what follows slightly away, so that outlines never cover thin things
  recede(on) { const gl = this.gl; if (on) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 6); } else gl.disable(gl.POLYGON_OFFSET_FILL); }

  finish(fade) {
    const gl = this.gl, { scene, flat, a, b, c, d } = this.targets;
    this.blend('none'); this.cull('back'); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat.fbo);
    gl.blitFramebuffer(0, 0, scene.w, scene.h, 0, 0, scene.w, scene.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    const pass = (name, to, u) => { this.use(name); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null); gl.viewport(0, 0, to ? to.w : scene.w, to ? to.h : scene.h); this.set(u); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass('bright', a, { uTex: flat.tex });
    pass('blur', b, { uTex: a.tex, uDir: [1, 0] }); pass('blur', a, { uTex: b.tex, uDir: [0, 1] });
    pass('blur', c, { uTex: a.tex, uDir: [1, 0] });
    for (let k = 0; k < 2; k++) { pass('blur', d, { uTex: c.tex, uDir: [1.6, 0] }); pass('blur', c, { uTex: d.tex, uDir: [0, 1.6] }); }
    pass('final', null, { uTex: flat.tex, uBloom: a.tex, uBloom2: c.tex, uFade: fade });
  }

  sky() {
    const gl = this.gl;
    this.use('sky'); gl.depthMask(false); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
  }
}
