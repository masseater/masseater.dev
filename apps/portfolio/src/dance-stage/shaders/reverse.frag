// note: 踊りを終わりから始まりへ逆向きに流す。
// uses: history
void main() {
  outColor = vec4(pastRgb(uv, DURATION - time), 1.0);
}
