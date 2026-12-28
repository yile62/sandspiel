precision highp float;
uniform sampler2D sheet;
uniform sampler2D data;
uniform sampler2D paper;
uniform vec2 grid;
uniform float night;
uniform bool rich;
uniform bool isSnapshot;
varying vec2 uv;

void main() {
  vec2 at = uv * 0.5 + 0.5;
  vec2 p = at * grid;
  vec3 fiber = texture2D(paper, p * (2.7 / 256.0)).rgb - 0.5;
  vec3 mottling = texture2D(paper, p / 745.0).rgb - 0.5;
  vec2 q = at + (fiber.xy * 0.45 + mottling.yz * 0.82) / grid;
  vec4 core = texture2D(sheet, q);
  // 渗色只扩散到临近的一两格，保留单粒沙和细枝的落点。
  vec2 radius = (1.05 + mottling.r * 0.65) / grid;
  vec4 surround = (texture2D(sheet, q + radius) + texture2D(sheet, q - radius)
    + texture2D(sheet, q + vec2(radius.x, -radius.y))
    + texture2D(sheet, q + vec2(-radius.x, radius.y))) * 0.25;
  float grain = fiber.z * 0.1;
  vec3 ivory = vec3(0.99, 0.98, 0.94);
  if (surround.a + core.a < 0.001) {
    gl_FragColor = isSnapshot ? vec4(ivory, 1.0) : vec4(0.0);
    return;
  }
  // 水滴接近时形成相连的湿笔，边沿仍能看出水流方向。
  vec4 wet = (texture2D(sheet, q + vec2(0.0, radius.y))
    + texture2D(sheet, q - vec2(0.0, radius.y))) * 0.5;
  // 让分散的火星带出纵向飞白，避免跳动时出现成排的小方块。
  float ember = smoothstep(0.12, 0.42, wet.r - wet.g);
  float pool = max(ember, smoothstep(0.1, 0.27, wet.b - wet.r));
  vec4 dye = core + surround * (rich ? 0.17 : 0.26) + wet * pool * 0.48;
  vec3 c = dye.rgb / dye.a;
  float rim = max(0.0, core.a - surround.a);
  float density = smoothstep(0.02, 0.89, core.a) + (1.0 - core.a) * surround.a * 0.54;
  density += pool * wet.a * (1.0 - density) * 0.94;
  c += ember * (rich ? vec3(0.04, 0.035, 0.0) : vec3(0.08, 0.12, 0.02));
  float dry = mottling.x * 0.22 + grain;
  int id = int(texture2D(data, vec2(1.0 - q.y, q.x)).r * 255.0 + 0.1);
  // 沙粒留白、山石斜皴、树皮纵纹和叶脉分别使用不同的笔向。
  if (id == 0 && surround.b > surround.r + 0.04) {
    // 水线外侧以邻格的湿色薄染，保留细流之间的留白。
    float bleed = smoothstep(0.04, 0.24, surround.b - surround.r);
    density += (1.0 - density) * bleed * (0.25 + 0.15 * mottling.g);
  } else if (id == 2) {
    dry += (step(0.34, fiber.r) - step(0.32, fiber.g)) * 0.19;
  } else if (id == 3) {
    float streak = texture2D(paper, vec2(p.x * 0.13, p.y + mottling.b) / 256.0).g;
    dry += smoothstep(0.7, 0.94, streak) * 0.35;
    // 逆着水面边缘提一层断续亮线，淡墨从浪尖向外散开。
    float crest = max(0.0, core.a - wet.a);
    dry += crest * (0.34 + streak * 0.46);
    density -= rim * (0.15 + mottling.b * 0.09);
  } else if (id == 13) {
    // 大块山石先分向背，再沿弯折的石脊叠披麻皴，墨线末端留飞白。
    vec3 face = texture2D(paper, p / 5200.0).rgb;
    float axis = p.x - p.y * 0.45 + face.r * 9.0 + mottling.g * 1.7;
    vec2 ridge = vec2(axis * 0.35, p.y * 0.075 + face.g) / 256.0;
    vec3 fold = texture2D(paper, ridge).rgb;
    float rake = texture2D(paper, vec2(axis * 1.45 + fold.g, p.y * 0.2) / 256.0).b;
    float fissure = 1.0 - smoothstep(0.015, 0.095, abs(fold.r - 0.47));
    dry += (face.g - 0.5) * 0.22 + (fold.r - 0.5) * 0.23;
    dry += (rake - 0.5) * 0.26 - fissure * (0.11 + fold.b * 0.24);
    dry += smoothstep(0.69, 0.95, rake) * (0.12 + fold.g * 0.3);
    if (rich) {
      // 折面内沿石脉勾出断续墨线，在向光一侧露出细窄的纸白。
      float seam = (1.0 - smoothstep(0.036, 0.14, abs(fold.r - 0.47))) * (0.48 + rake * 0.52);
      c = mix(c, vec3(0.02, 0.046, 0.065), seam * 0.8);
      dry += smoothstep(0.68, 0.85, rake) * smoothstep(0.36, 0.72, fold.r) * 0.46;
    }
  } else if (id == 11) {
    vec2 leaf = vec2(p.x + p.y * 0.7 + 1.6 * mottling.r, p.y * 0.34);
    float tip = texture2D(paper, leaf / 256.0).b;
    dry += smoothstep(0.57, 0.95, tip) * 0.26 - 0.08;
  } else if (id == 7 || id == 9) {
    float slope = id == 7 ? 0.08 : 0.55;
    vec2 brush = vec2((p.x - p.y * slope) * 1.16 + mottling.r, p.y * 0.13);
    float bristle = texture2D(paper, brush / 256.0).g;
    dry += (bristle - 0.5) * 0.27 + smoothstep(0.75, 0.94, bristle) * 0.21;
  }
  if (rich) {
    // 用湿色与周围的明暗差找轮廓，不给每个模拟格描边。
    vec3 delta = abs(core.rgb - surround.rgb);
    float contour = smoothstep(0.11, 0.39, max(delta.r, max(delta.g, delta.b)));
    float line = max(contour * 0.5, smoothstep(0.08, 0.46, rim));
    vec3 ink = vec3(0.025, 0.054, 0.073);
    if (id == 3 || id == 28) {
      // 水面破笔留白，水底薄染青墨，不遮住调入水中的颜色。
      float glint = smoothstep(0.065, 0.34, core.a - wet.a);
      c = mix(c, ivory, glint * (0.62 + 0.46 * mottling.r));
      line *= 0.22;
    } else if (id == 6 || id == 8 || id == 39) {
      ink = vec3(0.76, 0.055, 0.005);
      line *= 0.56;
    } else if (id == 2 || id == 20 || id == 21) {
      ink = vec3(0.22, 0.075, 0.034);
      line *= 0.85;
    } else if (id == 23 || id == 24 || id == 25 || id == 26) {
      // 薄雾与积雪的边沿保持轻盈。
      line *= 0.22;
    }
    c = mix(c, ink, line * (0.83 + fiber.g * 0.32));
    dry = dry * 0.92 - 0.05;
  }
  c = mix(c, ivory, clamp(0.08 + dry - 0.29 * rim, 0.0, 0.7));
  c *= 1.0 + min(0.0, dry) - rim * 0.19;
  // 入夜时让山石与水面随天光变冷，保留火和熔岩的亮色。
  if (id != 6 && id != 8) c *= mix(vec3(1.0), vec3(0.52, 0.68, 0.85), night);
  // 萤石入夜转亮，火种保留暖色。
  if (id == 41) c = mix(c, vec3(0.74, 1.0, 0.56) + grain, night * 0.86);
  if (id == 39) c += night * vec3(0.38, 0.13, 0.0);
  float a = clamp(density, 0.0, 1.0);
  gl_FragColor = isSnapshot ? vec4(mix(ivory, c, a), 1.0) : vec4(c * a, a);
}
