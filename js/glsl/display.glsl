precision highp float;
precision mediump sampler2D;
varying vec2 vUv;
uniform sampler2D uTexture;
uniform float smokeScale;
uniform bool rich;
uniform vec2 texelSize;
void main() {
  // 存取烟雾时保留模拟方向，把可见浓度压入普通的八位纹理。
  if (smokeScale > 0.0) {
    gl_FragColor = texture2D(uTexture, vUv) * smokeScale;
    return;
  }
  vec2 point = vec2(1.0 - vUv.y, vUv.x);
  vec3 color = texture2D(uTexture, point).rgb * 0.05;
  if (texelSize.x > 0.0) {
    // 烟雾沿升腾方向晕开，薄烟边沿轻染，浓烟保留原本的深色。
    vec2 diagonal = texelSize * vec2(1.75, 1.25);
    vec2 across = vec2(diagonal.x, -diagonal.y);
    vec3 mist = (texture2D(uTexture, point + diagonal).rgb
      + texture2D(uTexture, point - diagonal).rgb
      + texture2D(uTexture, point + across).rgb
      + texture2D(uTexture, point - across).rgb) * 0.0125;
    color = mix(color, mist, 0.52 - 0.31 * smoothstep(0.0, 0.68, color.r));
    if (rich) {
      // 浓烟压深成青墨，边缘只留薄染，层次跟随实际烟团升降。
      float soot = max(color.r, max(color.g, color.b));
      float line = max(0.0, soot - max(mist.r, max(mist.g, mist.b)));
      color = color * (0.86 + smoothstep(0.025, 0.5, soot) * 0.57)
        + vec3(0.11, 0.045, 0.0) * smoothstep(0.0, 0.36, soot) + line * 0.48;
    }
  }
  color = min(color, 0.9);
  color = vec3(1.0) - color;
  color *= vec3(0.99, 0.98, 0.94);
  // color *= 0.5;
  gl_FragColor = vec4(color, 1.0);
}
