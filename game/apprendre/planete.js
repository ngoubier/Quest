// Une planète qui tourne, dessinée point par point à partir de sa carte. Aucune bibliothèque.
// Cartes : Solar System Scope (CC BY 4.0), faites à partir des images de la NASA.
export function planete(canvas, anneaux, prete) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 p;uniform sampler2D carte,anneau;uniform vec2 ech;uniform float angle,pente,vue,soleil,ann,pix,air;
const float PI=3.14159265;
vec3 tourne(vec3 q){float c=cos(vue),s=sin(vue);q=vec3(q.x,c*q.y-s*q.z,s*q.y+c*q.z);c=cos(pente);s=sin(pente);return vec3(c*q.x+s*q.y,-s*q.x+c*q.y,q.z);}
vec4 surf(vec2 q,out float zz){float r2=dot(q,q);zz=-9.;if(r2>1.)return vec4(0.);float z=sqrt(1.-r2);zz=z;vec3 n=vec3(q,z),m=tourne(n);
 float lo=atan(m.x,m.z)+angle,la=asin(clamp(m.y,-1.,1.));vec3 t=texture2D(carte,vec2(fract(lo/(2.*PI)+.5),.5-la/PI)).rgb;
 float l=dot(n,normalize(vec3(-.55,.35,.76)));float j=mix(.10+1.08*smoothstep(-.12,.95,l),.72+.45*z,soleil);t*=j;t+=air*vec3(.35,.6,1.)*pow(1.-z,2.5)*.8*max(l+.25,0.);
 return vec4(t,1.)*smoothstep(0.,pix*2.5,1.-sqrt(r2));}
void main(){vec2 q=p*ech;float zz;vec4 s=surf(q,zz);
 if(ann>.5){vec3 n=vec3(0.,1.,0.);/* le plan des anneaux, dans le repère de la planète */
  vec3 o=tourne(vec3(q,0.)),d=tourne(vec3(0.,0.,1.));float t=-o.y/d.y;vec3 h=o+d*t;float R=length(h.xz);
  if(R>1.24&&R<2.27){vec4 a=texture2D(anneau,vec2((R-1.24)/1.03,.5));vec3 l=tourne(normalize(vec3(-.55,.35,.76)));float b=dot(h,l);float om=(b<0.&&length(h-l*b)<1.)?.25:1.;vec4 ca=vec4(a.rgb*om,1.)*a.a;if(t>zz)s=ca+s*(1.-a.a);}}
 gl_FragColor=s;}`));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(pr, n), U = Object.fromEntries(['carte', 'anneau', 'ech', 'angle', 'pente', 'vue', 'soleil', 'ann', 'pix', 'air'].map((n) => [n, u(n)])), T = {};
  const tex = (src, rep) => T[src] ??= (() => { const t = gl.createTexture(), o = { t, ok: false }, im = new Image(); im.onload = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); o.ok = true; prete?.(true); }; im.onerror = () => { delete T[src]; prete?.(false); }; im.src = src; return o; })();
  /** o : { carte, angle, pente (radians), vue, soleil, anneau, air, r : rayon en part de la demi-hauteur } */
  return { tex, dessine(o) {
    const w = canvas.width, h = canvas.height, t = tex(o.carte), a = tex(anneaux); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!t.ok || (o.anneau && !a.ok)) return false;
    const m = Math.min(w, h) * o.r; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(U.carte, 0); gl.uniform1i(U.anneau, 1);
    gl.uniform2f(U.ech, w / m, h / m); gl.uniform1f(U.angle, o.angle); gl.uniform1f(U.pente, o.pente ?? 0); gl.uniform1f(U.vue, o.vue ?? 0); gl.uniform1f(U.soleil, o.soleil ? 1 : 0); gl.uniform1f(U.ann, o.anneau ? 1 : 0); gl.uniform1f(U.air, o.air ?? 0); gl.uniform1f(U.pix, 2 / m);
    gl.drawArrays(gl.TRIANGLES, 0, 3); return true; } };
}
