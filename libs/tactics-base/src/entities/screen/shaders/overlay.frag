uniform vec2 res; uniform float time; uniform vec3 acc; uniform vec3 ink;
uniform sampler2D tBust; uniform sampler2D tText; uniform vec2 txS;
uniform float splash; uniform float rowK;
uniform vec4 bustR; uniform float bustF; uniform vec4 hexB;
uniform float txtOn; uniform float txtTop; uniform vec3 txt; uniform vec3 txtN; uniform vec2 txtB; uniform vec4 plate;
uniform vec4 brk; uniform vec3 brkP; uniform vec4 panel; uniform vec4 win; uniform vec4 ln; uniform float lnP; uniform float mon;
uniform float lbx; uniform float spd; uniform float fl;
uniform vec4 wipe; uniform float wKind; uniform float wCell; uniform float wMax;
float hexd(vec2 q){ q = abs(q); return max(q.y, q.y * 0.5 + q.x * 0.8660254) / 0.8660254; }
float tx(float sx, float sy){ if (sx < 0.0 || sy < 0.0 || sx >= txS.x || sy >= txS.y) return 0.0; return texture2D(tText, vec2((sx + 0.5) / txS.x, 1.0 - (sy + 0.5) / txS.y)).a; }
float bustA(vec2 p){ vec2 ub = (p + 0.5 - bustR.xy) / bustR.zw; if (ub.x <= 0.0 || ub.x >= 1.0 || ub.y <= 0.0 || ub.y >= 1.0) return 0.0; return texture2D(tBust, ub).a; }
vec3 gridInk(vec2 px){
  vec2 gp = px / 16.0; vec2 gs = vec2(1.0, 1.7320508);
  vec4 gC = floor(vec4(gp, gp - vec2(0.5, 1.0)) / gs.xyxy) + 0.5;
  vec4 gh = vec4(gp - gC.xy * gs, gp - (gC.zw + 0.5) * gs);
  vec2 ga = abs(dot(gh.xy, gh.xy) < dot(gh.zw, gh.zw) ? gh.xy : gh.zw);
  return max(ga.x, ga.x * 0.5 + ga.y * 0.8660254) * 2.0 > 0.9 ? mix(ink, acc, 0.07) : ink;
}
vec4 drawText(vec2 px, vec4 o){
  if (plate.z > plate.x && px.x >= plate.x && px.x < plate.z && px.y >= plate.y && px.y < plate.w) o = vec4(px.x < plate.x + 2.0 || px.y < plate.y + 1.0 ? acc : ink, 1.0);
  float tu = px.x - txt.x; float ts = txt.z; float ly = txt.y - px.y;
  if (txtOn < 0.5 || tu < 0.0 || tu >= txtB.x + 2.0) return o;
  if (ly >= 0.0 && ly < 18.0) {
    if (tx(tu, floor(ly)) > 0.5) o = vec4(mix(acc, vec3(1.0), 0.35), 1.0);
    else if (tx(tu - 1.0, floor(ly) - 1.0) > 0.5) o = vec4(ink, 1.0);
  }
  float ny = (ly - 20.0) / ts;
  if (ny >= 0.0 && ny < txtN.x * 18.0) {
    float line = floor(ny / 18.0); float sx = floor(tu / ts); float sy = 18.0 + floor(ny);
    if (sx < (txtN.z - line) * txtN.y) {
      if (tx(sx, sy) > 0.5) o = vec4(0.96, 0.94, 0.87, 1.0);
      else if (tx(sx - 1.0, sy - 1.0) > 0.5) o = vec4(ink, 1.0);
    }
  }
  return o;
}
vec4 gate(vec2 px, vec4 o){
  float p = wipe.x; vec2 uv = px / res; vec3 c = ink; float a = 0.0;
  vec3 steel = mix(ink, vec3(0.42, 0.45, 0.52), 0.5);
  if (wKind < 1.5) {
    float hw = res.x * 0.5; float edge = floor(p * (hw + 1.0));
    float sgn = px.x < hw ? 1.0 : -1.0; float dxs = px.x < hw ? px.x : res.x - 1.0 - px.x;
    if (dxs < edge) {
      float fe = edge - dxs; c = steel; a = 1.0;
      float pan = mod(fe, 26.0); if (pan < 1.0) c *= 0.55; else if (pan < 2.0) c *= 1.3;
      if (mod(px.y, 46.0) < 1.0) c *= 0.6;
      if (fe < 9.0) c = mod(px.y + fe * sgn, 12.0) < 6.0 ? acc : ink;
      if (fe < 1.0) c = ink;
    }
  } else if (wKind < 2.5) {
    float bc = floor(px.x / 6.0); float top = clamp(p * 1.7 - h21(vec2(bc, 3.0)) * 0.7, 0.0, 1.0) * (res.y + 4.0);
    if (px.y < top) {
      float dd = top - px.y; a = 1.0; c = mix(ink, acc, mod(bc, 2.0) < 1.0 ? 0.1 : 0.17);
      if (dd < 2.0) c = mix(acc, vec3(1.0), 0.4); else if (dd < 10.0) c = mix(ink, acc, 0.55);
      if (mod(px.x, 6.0) < 1.0) c = ink;
    }
  } else if (wKind < 3.5) {
    vec2 dv = px - res * 0.5; float ang = fract(atan(dv.x, dv.y) / 6.2831853 + 1.0); float lim = p * 1.03;
    if (ang < lim) {
      float back = lim - ang; a = 1.0; c = ink;
      if (back < 0.012) c = mix(acc, vec3(1.0), 0.5); else if (back < 0.1) c = mix(ink, acc, 0.5 - back * 4.0);
      if (mod(length(dv), 26.0) < 1.0 || abs(dv.x) < 0.5 || abs(dv.y) < 0.5) c = mix(c, acc, 0.35);
    }
  } else if (wKind < 4.5) {
    float row = floor(px.y / 3.0); float q = clamp((p * 1.35 - h21(vec2(row, 5.0))) / 0.35, 0.0, 1.0);
    float uu = mod(row, 2.0) < 1.0 ? uv.x : 1.0 - uv.x;
    if (uu < q) { a = 1.0; c = ink; if (q - uu < 0.03 && q < 0.999) c = mix(acc, vec3(1.0), 0.4); else if (h21(px + floor(time * 20.0)) > 0.985) c = mix(ink, acc, 0.6); }
  } else if (wKind < 5.5) {
    float s = uv.x * 0.78 + (1.0 - uv.y) * 0.22 + (h21(vec2(floor(px.y / 3.0), 3.0)) - 0.5) * 0.05;
    float dd = p * 1.45 - s;
    if (dd > 0.0) { float i = floor(dd / 0.07); a = 1.0; c = i < 1.0 ? vec3(0.81, 0.33, 0.27) : i < 2.0 ? vec3(0.9, 0.73, 0.23) : i < 3.0 ? vec3(0.31, 0.5, 0.84) : i < 4.0 ? vec3(0.35, 0.65, 0.37) : ink; }
  } else {
    float rowH = res.y / 6.0; float i = floor(px.y / rowH); float q = clamp(p * 1.6 - (5.0 - i) * 0.12, 0.0, 1.0);
    float uu = mod(i, 2.0) < 1.0 ? uv.x : 1.0 - uv.x;
    if (uu < q) {
      float ly = px.y - i * rowH; a = 1.0; c = steel;
      if (ly < 1.0 || ly > rowH - 2.0) c = ink; else if (ly < 6.0 || ly > rowH - 7.0) c = mod(px.x + ly, 12.0) < 6.0 ? acc : ink;
      if ((q - uu) * res.x < 4.0 && q < 0.999) c = acc;
    }
  }
  return a > 0.5 ? vec4(c, 1.0) : o;
}
void main(){
  vec2 px = floor(gl_FragCoord.xy);
  vec4 o = vec4(0.0);
  if (spd > 0.0) {
    float cx = abs(px.x / res.x - 0.5) * 2.0; float cm = px.x;
    float vs = 240.0 + h21(vec2(cm, 2.0)) * 420.0;
    float sg = h21(vec2(cm, floor((px.y + time * vs) / (30.0 + h21(vec2(cm, 5.0)) * 60.0))));
    if (cx > 0.45 && h21(vec2(cm, 7.0)) < spd * 0.42 * (cx - 0.3) && sg > 0.5) o = vec4(mix(vec3(1.0, 0.97, 0.9), acc, step(0.6, h21(vec2(cm, 11.0))) * 0.6), 1.0);
  }
  if (splash > 0.5) {
    vec3 c = mix(ink, acc, px.y / res.y > 0.6 ? 0.24 : 0.16);
    float row = floor((px.y - px.x * rowK) / 2.0);
    float sp = 90.0 + h21(vec2(row, 3.0)) * 380.0; float len = 26.0 + h21(vec2(row, 9.0)) * 80.0;
    float seg = h21(vec2(row, floor((px.x + time * sp) / len)));
    if (h21(vec2(row, 1.0)) > 0.45 && seg > 0.6) c = mix(c, acc, 0.5);
    if (h21(vec2(row, 4.0)) > 0.9 && seg > 0.5) c = mix(c, vec3(1.0), 0.7);
    o = vec4(c, 1.0);
  }
  if (brkP.x > 0.5) {
    float ex = min(abs(px.x - brk.x), abs(px.x - brk.z)); float ey = min(abs(px.y - brk.y), abs(px.y - brk.w)); float L = brkP.y;
    if (px.x >= brk.x - 1.0 && px.x <= brk.z + 1.0 && px.y >= brk.y - 1.0 && px.y <= brk.w + 1.0) {
      if ((ex < 2.0 && ey < L + 1.0) || (ey < 2.0 && ex < L + 1.0)) o = vec4(ink, 1.0);
      if (px.x >= brk.x && px.x <= brk.z && px.y >= brk.y && px.y <= brk.w) {
        if ((ex < 1.0 && ey < L) || (ey < 1.0 && ex < L)) o = vec4(mix(acc, vec3(1.0), 0.35), 1.0);
        float dy = px.y - brkP.z;
        if (brkP.z >= 0.0 && dy >= 0.0 && dy < 1.0) o = vec4(mix(acc, vec3(1.0), 0.5), 1.0);
        else if (brkP.z >= 0.0 && dy >= 3.0 && dy < 4.0) o = vec4(mix(ink, acc, 0.75), 1.0);
      }
    }
  }
  if (lnP > 0.0) {
    vec2 pa = px + 0.5 - ln.xy; vec2 ba = ln.zw - ln.xy; float bl = max(length(ba), 1.0);
    float dl = length(pa - ba * clamp(dot(pa, ba) / (bl * bl), 0.0, lnP));
    if (dl < 1.7) o = vec4(dl < 0.8 ? mix(acc, vec3(1.0), 0.35) : ink, 1.0);
    if (max(abs(pa.x), abs(pa.y)) < 2.5) o = vec4(mix(acc, vec3(1.0), 0.35), 1.0);
  }
  if (win.z > win.x && px.x >= win.x && px.x < win.z && px.y >= win.y && px.y < win.w) {
    float nt = (win.z - px.x) + (px.y - win.y);
    if (nt >= 9.0) {
      float eb = min(min(px.x - win.x, win.z - 1.0 - px.x), min(px.y - win.y, win.w - 1.0 - px.y));
      o = vec4(eb < 1.0 || nt < 10.5 || win.w - px.y <= 3.0 ? acc : gridInk(px), 1.0);
    }
  }
  if (mon > 0.5 && px.x >= bustR.x && px.x < bustR.x + bustR.z && px.y >= bustR.y && px.y < bustR.y + bustR.w) {
    float em = min(min(px.x - bustR.x, bustR.x + bustR.z - 1.0 - px.x), min(px.y - bustR.y, bustR.y + bustR.w - 1.0 - px.y));
    o = vec4(em < 1.0 ? mix(ink, acc, 0.6) : mix(ink, acc, mod(px.y, 3.0) < 1.0 ? 0.2 : 0.12), 1.0);
  }
  if (hexB.w > 0.5) {
    float m = hexd((px - hexB.xy) / hexB.z);
    if (m < 1.0) { vec3 c = mix(ink, acc, mod(px.y, 4.0) < 1.0 ? 0.13 : 0.2); if (m > 0.9 && m < 0.935) c = acc; o = vec4(c, 1.0); }
    else if (m > 1.06 && m < 1.085) o = vec4(mix(ink, acc, 0.6), 1.0);
  }
  if (bustR.z > 0.5) {
    vec2 ub = (px + 0.5 - bustR.xy) / bustR.zw;
    if (ub.x > 0.0 && ub.x < 1.0 && ub.y > 0.0 && ub.y < 1.0) {
      vec4 b = texture2D(tBust, ub);
      if (b.a > 0.5) o = vec4(mix(b.rgb / b.a, vec3(1.0), bustF), 1.0);
      else if (bustA(px - vec2(3.0, -3.0)) > 0.5) o = vec4(mix(ink, acc, 0.4), 1.0);
    }
  }
  if (panel.w > 0.5) {
    float pd = panel.z < 0.5 ? px.x - floor(panel.x + px.y * panel.y) : floor(panel.x + px.x * panel.y) - px.y;
    if (pd >= 0.0) {
      vec2 gp = px / 16.0; vec2 gs = vec2(1.0, 1.7320508);
      vec4 gC = floor(vec4(gp, gp - vec2(0.5, 1.0)) / gs.xyxy) + 0.5;
      vec4 gh = vec4(gp - gC.xy * gs, gp - (gC.zw + 0.5) * gs);
      vec2 ga = abs(dot(gh.xy, gh.xy) < dot(gh.zw, gh.zw) ? gh.xy : gh.zw);
      vec3 pc = max(ga.x, ga.x * 0.5 + ga.y * 0.8660254) * 2.0 > 0.9 ? mix(ink, acc, 0.07) : ink;
      o = vec4(pd < 2.0 ? acc : pd >= 4.0 && pd < 5.0 ? mix(ink, acc, 0.55) : pc, 1.0);
    }
  }
  if (txtTop < 0.5) o = drawText(px, o);
  if (lbx > 0.5 && (px.y < lbx || px.y >= res.y - lbx)) o = vec4(ink * 0.6, 1.0);
  if (wipe.x > 0.0) {
    if (wKind > 0.5) o = gate(px, o);
    else {
      vec2 p = px / wCell; vec2 s = vec2(1.0, 1.7320508);
      vec4 hC = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
      vec4 h = vec4(p - hC.xy * s, p - (hC.zw + 0.5) * s);
      vec4 hc = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hC.xy) : vec4(h.zw, hC.zw + 0.5);
      float dist = clamp(length(hc.zw * s * wCell - wipe.zw) / wMax, 0.0, 1.0);
      if (wipe.y > 0.5) dist = 1.0 - dist;
      float sv = (wipe.x * 1.4 - dist) / 0.4;
      if (sv > 0.0) {
        vec2 ah = abs(hc.xy); float hd = max(ah.x, ah.x * 0.5 + ah.y * 0.8660254) * 2.0;
        if (hd <= clamp(sv * 1.5, 0.0, 1.0) * 1.04) o = vec4(sv < 0.3 ? mix(acc, vec3(1.0), 0.25) : sv < 0.55 ? mix(acc, ink, 0.55) : ink, 1.0);
      }
    }
  }
  if (txtTop > 0.5) o = drawText(px, o);
  if (fl > 0.0) o = mix(o, vec4(1.0), fl);
  gl_FragColor = o;
}
