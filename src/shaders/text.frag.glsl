uniform sampler2D uAtlas;
uniform float uGlow;
varying vec2 vAtlas;
varying vec3 vColor;
varying float vOpacity;
varying float vCloud;

void main() {
  float glyph = texture2D(uAtlas, vAtlas).a;
  if (glyph < 0.028 || vOpacity < 0.005) discard;
  float strength = min(glyph * vOpacity * (1.0 + vCloud * 0.21 * uGlow), 1.0);
  gl_FragColor = vec4(min(vColor, vec3(1.0)) * strength, strength);
}
