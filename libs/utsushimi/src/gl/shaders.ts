/** @hime5 utsushimi.shaders.vertex-shader */
export const VERTEX_SHADER = `#version 300 es
    in vec2 aPos; in vec2 aUV; out vec2 vUV; out vec2 vScr; uniform vec4 uView;
    void main(){ vec2 p = vec2((aPos.x - uView.x) * uView.z, -(aPos.y - uView.y) * uView.w);
      vUV = aUV; vScr = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

/** @hime5 utsushimi.shaders.fragment-shader */
export const FRAGMENT_SHADER = `#version 300 es
    precision highp float; in vec2 vUV; in vec2 vScr; out vec4 o;
    uniform sampler2D uTex; uniform sampler2D uMask; uniform float uAlpha; uniform int uMode;
    uniform vec4 uSel1; uniform vec4 uSel2; uniform vec3 uTint;
    void main(){
      vec4 c = texture(uTex, vUV);
      c.rgb *= uTint;
      if (uMode == 2) { o = vec4(c.a * uAlpha); return; }
      float f = 1.0;
      vec4 m = texture(uMask, vScr);
      if (dot(uSel1, vec4(1.0)) > 0.5) f *= dot(m, uSel1);
      if (dot(uSel2, vec4(1.0)) > 0.5) f *= dot(m, uSel2);
      c *= uAlpha * f;
      if (uMode == 1) o = vec4(vec3(1.0 - c.a) + c.rgb, 1.0); else o = c;
    }`;
