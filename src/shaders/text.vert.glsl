attribute vec3 cloud;
attribute vec3 bud;
attribute vec3 bloom;
attribute vec3 budU;
attribute vec3 budV;
attribute vec3 bloomU;
attribute vec3 bloomV;
attribute vec4 atlasRect;
attribute vec4 aLayout;
attribute vec4 tone;
attribute vec3 timing;

uniform float uTime;
uniform vec3 uPetal;
uniform vec3 uLeaf;

varying vec2 vAtlas;
varying vec3 vColor;
varying float vOpacity;
varying float vCloud;

void main() {
  float assembling = smoothstep(timing.x - 0.57, timing.x + 1.06, uTime);
  float progress = smoothstep(timing.y, timing.y + 1.70 + 0.33 * aLayout.w, uTime);
  float scattered = 1.0 - assembling;
  vec3 finalCenter = mix(bud, bloom, progress);
  float phase = aLayout.w * 6.28318;
  vec3 curve = vec3(-cloud.z, sin(phase) * 3.4, cloud.x) * 0.18;
  vec3 drifting = cloud + vec3(sin(uTime + phase) * 0.24, cos(uTime * 0.8 + phase) * 0.33, 0.0);
  vec3 center = mix(drifting, finalCenter, assembling) + curve * (assembling * scattered);
  vec3 u = normalize(mix(budU, bloomU, progress));
  vec3 v = normalize(mix(budV, bloomV, progress));
  vec4 viewCenter = modelViewMatrix * vec4(center, 1.0);
  vec3 viewU = normalize(mat3(modelViewMatrix) * u);
  vec3 viewV = normalize(mat3(modelViewMatrix) * v);
  vec3 normal = normalize(cross(viewU, viewV));
  vec3 eye = normalize(-viewCenter.xyz);
  float side = dot(normal, eye);
  vec3 worldNormal = normalize(cross(u, v));
  vec3 light = vec3(-0.41, 0.86, 0.30);
  float diffuse = abs(dot(worldNormal, light));

  // Readable on either face, while every assembled word follows its local surface.
  float upright = viewV.y < 0.0 ? -1.0 : 1.0;
  viewU *= (side < 0.0 ? -1.0 : 1.0) * upright;
  viewV *= upright;
  viewU = mix(viewU, vec3(1.0, 0.0, 0.0), scattered * scattered);
  viewV = mix(viewV, vec3(0.0, 1.0, 0.0), scattered * scattered);
  float width = mix(mix(aLayout.x, aLayout.y, progress), mix(0.10, 0.53, timing.z * timing.z), scattered);
  float textHeight = width / aLayout.z * mix(1.24, 1.0, scattered);
  viewCenter.xyz += viewU * position.x * width + viewV * position.y * textHeight;
  gl_Position = projectionMatrix * viewCenter;
  vAtlas = atlasRect.xy + (position.xy + 0.5) * atlasRect.zw;

  bool petal = tone.x < 0.5;
  vec3 base = petal ? uPetal : uLeaf;
  vec3 shade = petal ? mix(vec3(0.80, 0.47, 0.58), vec3(1.0, 0.91, 0.95), tone.w) :
    mix(vec3(0.49, 0.73, 0.56), vec3(0.90, 1.0, 0.91), tone.w);
  float rim = tone.z * 0.30;
  float heightShade = petal ? 0.71 + 0.38 * smoothstep(0.08, 0.97, tone.y) : 1.0;
  float brightness = (0.68 + 0.47 * diffuse + rim) * heightShade * (0.89 + tone.w * 0.15);
  vec3 flying = petal ? mix(base, vec3(1.0, 0.39, 0.91), 0.51) : mix(base, vec3(0.35, 1.0, 0.68), 0.45);
  vColor = mix(base * shade * brightness, flying, scattered * 0.79);
  float awake = smoothstep(timing.z * 1.25 - 0.09, timing.z * 1.25 + 0.53, uTime);
  float facing = mix(0.52 + 0.48 * abs(side), 1.0, scattered);
  vOpacity = awake * facing * mix(petal ? 0.94 : 1.16, 0.58 + 0.29 * timing.z, scattered);
  vCloud = scattered;
}
