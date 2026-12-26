precision highp float;
uniform sampler2D sheet;
uniform sampler2D data;
uniform sampler2D paper;
uniform vec2 grid;
uniform float night;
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
  vec4 dye = core + surround * 0.26 + wet * pool * 0.48;
  vec3 c = dye.rgb / dye.a;
  float rim = max(0.0, core.a - surround.a);
  float density = smoothstep(0.02, 0.89, core.a) + (1.0 - core.a) * surround.a * 0.54;
  density += pool * wet.a * (1.0 - density) * 0.94;
  c += ember * vec3(0.08, 0.12, 0.02);
  float dry = mottling.x * 0.22 + grain;
  int id = int(texture2D(data, vec2(1.0 - q.y, q.x)).r * 255.0 + 0.1);
  // 沙粒留白、山石斜皴、树皮纵纹和叶脉分别使用不同的笔向。
  if (id == 2) {
    dry += (step(0.34, fiber.r) - step(0.32, fiber.g)) * 0.19;
  } else if (id == 3) {
    float streak = texture2D(paper, vec2(p.x * 0.13, p.y + mottling.b) / 256.0).g;
    dry += smoothstep(0.7, 0.94, streak) * 0.35;
  } else if (id == 11) {
    vec2 leaf = vec2(p.x + p.y * 0.7 + 1.6 * mottling.r, p.y * 0.34);
    float tip = texture2D(paper, leaf / 256.0).b;
    dry += smoothstep(0.57, 0.95, tip) * 0.26 - 0.08;
  } else if (id == 7 || id == 13 || id == 9) {
    float slope = id == 7 ? 0.08 : 0.55;
    vec2 brush = vec2((p.x - p.y * slope) * 1.16 + mottling.r, p.y * 0.13);
    float bristle = texture2D(paper, brush / 256.0).g;
    dry += (bristle - 0.5) * 0.27 + smoothstep(0.75, 0.94, bristle) * 0.21;
  }
  c = mix(c, ivory, clamp(0.08 + dry - 0.29 * rim, 0.0, 0.7));
  c *= 1.0 + min(0.0, dry) - rim * 0.19;
  // 入夜时让山石与水面随天光变冷，保留火和熔岩的亮色。
  if (id != 6 && id != 8) c *= mix(vec3(1.0), vec3(0.52, 0.68, 0.85), night);
  float a = clamp(density, 0.0, 1.0);
  gl_FragColor = isSnapshot ? vec4(mix(ivory, c, a), 1.0) : vec4(c * a, a);
}
