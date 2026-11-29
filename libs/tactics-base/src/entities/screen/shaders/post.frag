uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tNormal;
uniform vec2 res; uniform float ss; uniform float cnear; uniform float cfar; uniform float ortho; uniform float thr; uniform float eps; uniform float zref;
uniform float uScene; uniform float hl; uniform float time; uniform float stars; uniform float halfW; uniform float halfH;
uniform vec3 camPos; uniform vec3 camRight; uniform vec3 camUp; uniform vec3 camFwd; uniform vec3 sky[5]; uniform vec3 cloudTint; uniform float cloud;
uniform vec4 fog; uniform vec2 fogP; uniform vec2 fogD; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunOn;
uniform float dim; uniform vec3 foc; uniform float focN; uniform float focT; uniform vec3 acc; uniform float rings; uniform vec4 hov; uniform float hovN;
varying vec2 vUv;
float lin(float d){ if (ortho > 0.5) return cnear + d * (cfar - cnear); float z = d * 2.0 - 1.0; return 2.0 * cnear * cfar / (cfar + cnear - z * (cfar - cnear)); }
float rawd(vec2 o){ return texture2D(tDepth, vUv + o / res).r; }
vec3 nor(vec2 o){ return texture2D(tNormal, vUv + o / res).rgb * 2.0 - 1.0; }
float hexd(vec2 q){ q = abs(q); return max(q.y, q.y * 0.5 + q.x * 0.8660254) / 0.8660254; }
float cellD(vec2 q, float n){
  float m = hexd(q);
  if (n > 1.5) {
    m = min(m, min(hexd(q - vec2(0.0, 1.7320508)), hexd(q + vec2(0.0, 1.7320508))));
    m = min(m, min(hexd(q - vec2(1.5, 0.8660254)), hexd(q + vec2(1.5, 0.8660254))));
    m = min(m, min(hexd(q - vec2(1.5, -0.8660254)), hexd(q + vec2(1.5, -0.8660254))));
  }
  return m;
}
vec3 skyAt(vec3 dir, vec2 px){
  int j = int(floor(clamp(sqrt(max(dir.y, 0.0) / 0.5), 0.0, 0.999) * 5.0));
  vec2 cd = normalize(dir.xz + vec2(0.00001, 0.0));
  float cl = vn(vec2(cd.x * 4.0 + cd.y * 3.0 + time * 0.004, dir.y * 26.0));
  if (cl > 0.66 && dir.y > 0.03 && j > 0) j = j - 1;
  vec3 c = sky[j];
  if (stars > 0.5 && dir.y > 0.06 && h21(floor(px) + 7.0) > 0.9975) c = mix(c, vec3(0.86, 0.9, 1.0), 0.7);
  if (sunOn > 0.5) { float sd = dot(dir, sunDir); if (sd > 0.9992) c = sunCol; else if (sd > 0.9972) c = mix(c, sunCol, 0.4); }
  float az = atan(dir.x, dir.z); float sa = az < 0.0 ? az + 6.2831853 : az;
  float m = min(smoothstep(3.752, 4.0, sa) + 1.0 - smoothstep(1.76, 2.015, sa), 1.0);
  float h1 = m * (0.03 + 0.07 * (vn(cd * 5.0 + 3.7) * 0.6 + vn(cd * 13.0 + 9.1) * 0.4));
  float h2 = m * (0.008 + 0.05 * (vn(cd * 8.0 + 21.3) * 0.6 + vn(cd * 21.0 + 5.2) * 0.4));
  float isl = max(max(0.0, 0.02 - abs(sa - 3.27) * 0.22) * (0.6 + 0.8 * vn(cd * 60.0)), max(0.0, 0.03 - abs(sa - 3.56) * 0.2) * (0.5 + 0.9 * vn(cd * 45.0 + 7.0)));
  vec3 far = mix(sky[0], sky[3], 0.4);
  if (m > 0.0 && dir.y < h2) c = mix(sky[0], sky[4], 0.62);
  else if (m > 0.0 && dir.y < h1) c = dir.y > 0.078 ? mix(far, vec3(0.96), stars > 0.5 ? 0.2 : 0.55) : far;
  else if (isl > 0.0 && dir.y < isl) c = mix(sky[0], sky[4], 0.45);
  return c;
}
void main(){
  vec4 col = texture2D(tColor, vUv);
  float raw = texture2D(tDepth, vUv).r;
  vec2 px = gl_FragCoord.xy / ss; vec2 ndc = vUv * 2.0 - 1.0;
  if (raw >= 0.9999) {
    if (uScene > 0.5) {
      vec3 dir = ortho > 0.5 ? vec3(0.0, 0.0, 1.0) : normalize(camFwd + camRight * ndc.x * halfW + camUp * ndc.y * halfH);
      col = vec4(skyAt(dir, px) * mix(1.0, 0.5, dim), 1.0);
    }
    gl_FragColor = col; return;
  }
  float d = lin(raw); vec3 n = nor(vec2(0.0));
  vec2 o[4]; o[0] = vec2(1.0, 0.0); o[1] = vec2(-1.0, 0.0); o[2] = vec2(0.0, 1.0); o[3] = vec2(0.0, -1.0);
  float de = step(eps, max(rawd(o[0]) + rawd(o[1]) - 2.0 * raw, rawd(o[2]) + rawd(o[3]) - 2.0 * raw));
  float lt = thr * (1.0 + 3.0 * (d / zref) * (d / zref)); float ne = 0.0;
  for (int i = 0; i < 4; i++) {
    vec3 nn = nor(o[i]);
    float bias = clamp(smoothstep(-0.01, 0.01, dot(vec3(1.0), n - nn)), 0.0, 1.0);
    if (abs(lin(rawd(o[i])) - d) < lt) ne += step(0.2, 1.0 - dot(n, nn)) * bias;
  }
  vec3 w = vec3(0.0);
  if (uScene > 0.5) {
    w = ortho > 0.5 ? camPos + camRight * ndc.x * halfW + camUp * ndc.y * halfH + camFwd * d : camPos + (camFwd + camRight * ndc.x * halfW + camUp * ndc.y * halfH) * d;
    if (cloud > 0.5 && vn(w.xz * 0.17 + time * vec2(0.06, 0.025)) > 0.6) col.rgb *= cloudTint;
  }
  if (de > 0.0) col.rgb *= vec3(0.24, 0.27, 0.34);
  else if (ne > 0.0) col.rgb = min(col.rgb * hl + 0.02, vec3(1.0));
  if (uScene > 0.5) {
    if (hov.w > 0.5 && abs(w.y - hov.z) < 0.09) {
      float m = cellD(w.xz - hov.xy, hovN);
      if (m > 0.8 && m < 0.93 && (hovN > 1.5 || fract(atan(w.z - hov.y, w.x - hov.x) * 1.9099 + time * 1.5) < 0.6)) col.rgb = vec3(0.95, 0.84, 0.47);
    }
    float fd = fog.w > 0.5 ? dot(w.xz - fogP, fogD) : length(w.xz - camPos.xz);
    float f = clamp((fd - fog.x) / (fog.y - fog.x), 0.0, 1.0);
    col.rgb = mix(col.rgb, sky[0], floor(f * 14.0 + 0.5) / 14.0 * fog.z);
    if (dim > 0.0) {
      vec2 q = w.xz - foc.xy; float m = cellD(q, focN);
      float kk = m < 1.0 ? 0.0 : m < 1.7 ? 0.5 : 1.0;
      col.rgb *= mix(vec3(1.0), vec3(0.3, 0.33, 0.46), kk * dim);
      if (abs(w.y - foc.z) < 0.09 && m > 0.82 && m < 0.96) col.rgb = mix(acc, vec3(1.0), 0.35);
      if (rings > 0.5) {
        float hm = hexd(q);
        for (int i = 0; i < 2; i++) {
          float rad = mod(focT * 6.0 + float(i) * 7.0, 14.0) + 1.0;
          if (focT * 6.0 + 1.0 > rad - 0.5 && abs(hm - rad) < 0.07) col.rgb = mix(col.rgb, acc, 0.8 * (1.0 - rad / 15.0));
        }
      }
    }
  }
  gl_FragColor = col;
}
