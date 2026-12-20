#undef main
void main() {
  fragmentBody();
  outColor = clamp(outColor, 0.0, 1.0);
}
