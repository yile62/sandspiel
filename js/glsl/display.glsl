precision highp float;
precision mediump sampler2D;
varying vec2 vUv;
uniform sampler2D uTexture;
uniform float smokeScale;
void main() {
  // 存取烟雾时保留模拟方向，把可见浓度压入普通的八位纹理。
  if (smokeScale > 0.0) {
    gl_FragColor = texture2D(uTexture, vUv) * smokeScale;
    return;
  }
  vec3 color = texture2D(uTexture, vec2(1.0 - vUv.y,vUv.x)).rgb * 0.1;
  color *= 0.5;
  color = min(color, 0.9);
  color = vec3(1.0) - color;
  color *= vec3(0.99, 0.98, 0.94);
  // color *= 0.5;
  gl_FragColor = vec4(color, 1.0);
}
