precision highp float;
uniform sampler2D data;
uniform sampler2D paper;
uniform sampler2D palette;
uniform float t;
varying vec2 uv;
#pragma glslify: watercolor = require('./watercolor.glsl')

void main() {
  // 模拟数据按列存储，先在原始网格上为各材料调色。
  vec2 pos = uv * 0.5 + 0.5;
  vec4 cell = texture2D(data, vec2(1.0 - pos.y, pos.x));
  int id = int(cell.r * 255.0 + 0.1);
  if (id == 0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec2 p = gl_FragCoord.xy;
  vec3 wash = texture2D(paper, p / 4100.0).rgb;
  vec3 fleck = texture2D(paper, p / 840.0).rgb;
  float value = clamp(0.52 * wash.r + 0.33 * fleck.g + cell.g * 0.3, 0.0, 1.0);
  vec3 c = vec3(0.1, 0.15, 0.16);
  if (id == 1) {
    c += value * 0.18;
  } else if (id == 2) {
    c = mix(vec3(0.56, 0.31, 0.09), vec3(0.98, 0.79, 0.46), value);
  } else if (id == 3) {
    // 水纹沿水平方向缓慢流动，冰块保留下方的冷青色。
    float ripple = texture2D(paper, vec2(p.x * 0.09 + t * 0.012, p.y * 0.69 + wash.g) / 256.0).b;
    c = mix(vec3(0.02, 0.29, 0.38), vec3(0.55, 0.81, 0.78), value * 0.62 + ripple * 0.38);
    c += 0.29 * smoothstep(0.68, 1.0, ripple);
    c = watercolor(cell, c);
  } else if (id == 4) {
    c = mix(vec3(0.49, 0.41, 0.57), vec3(0.87, 0.85, 0.91), value);
  } else if (id == 5) {
    c = mix(vec3(0.18, 0.21, 0.41), vec3(0.56, 0.59, 0.85), value);
  } else if (id == 6 || id == 8) {
    // 火焰核心透出暖黄，岩浆表面留下较深的冷却纹。
    float heat = texture2D(paper, vec2(p.x * 0.24, p.y * 0.1 - t * 0.04) / 256.0).r;
    if (id == 6) {
      c = mix(vec3(0.83, 0.13, 0.04), vec3(1.0, 0.88, 0.4), smoothstep(0.35, 0.91, cell.g * 0.51 + heat * 0.48));
    } else {
      c = mix(vec3(0.43, 0.09, 0.06), vec3(0.98, 0.37, 0.06), heat);
      c += 0.32 * smoothstep(0.69, 0.86, value);
    }
  } else if (id == 7) {
    c = mix(vec3(0.19, 0.12, 0.09), vec3(0.6, 0.4, 0.24), value);
  } else if (id == 9) {
    c = mix(vec3(0.32, 0.63, 0.79), vec3(0.89, 0.98, 1.0), value);
  } else if (id == 11) {
    c = mix(vec3(0.025, 0.18, 0.15), vec3(0.39, 0.6, 0.34), value);
  } else if (id == 12) {
    c = mix(vec3(0.31, 0.46, 0.06), vec3(0.77, 0.87, 0.19), value);
  } else if (id == 13) {
    c = mix(vec3(0.085, 0.14, 0.16), vec3(0.59, 0.63, 0.6), value);
  } else if (id == 14) {
    c = 0.55 + 0.25 * cos(vec3(0.0, 2.1, 4.2) + cell.g * 24.0 + t * 0.012);
  } else if (id == 15) {
    c = vec3(0.48, 0.14, 0.09) + 0.18 * value;
  } else if (id == 16) {
    c = mix(vec3(0.09, 0.07, 0.14), vec3(0.33, 0.27, 0.4), value);
  } else if (id == 17) {
    c = vec3(0.65, 0.04, 0.1) + 0.24 * value;
  } else if (id == 18) {
    c = mix(vec3(0.48, 0.18, 0.28), vec3(0.93, 0.67, 0.61), value);
  } else if (id == 19) {
    c = cell.b < 0.002 ? vec3(0.52, 0.32, 0.13) :
        mix(vec3(0.75, 0.08, 0.16), vec3(1.0, 0.62, 0.28), cell.b);
  } else if (id >= 20) {
    c = texture2D(palette, vec2((float(id) + 0.5) / 64.0, 0.5)).rgb;
    c *= 0.73 + value * 0.55;
    // 错缝铺砖，琉璃与雾气透出底色，海绵吸水后逐渐变深。
    if (id == 22) {
      vec2 joint = mod(p + vec2(mod(floor(p.y / 5.0), 2.0) * 6.0, 0.0), vec2(12.0, 5.0));
      c += (1.0 - step(1.0, min(joint.x, joint.y))) * 0.14;
    } else if (id == 23 || id == 25 || id == 26) {
      float alpha = 0.28 + 0.48 * wash.r;
      gl_FragColor = vec4(c * alpha, alpha);
      return;
    } else if (id == 28 || id == 36) {
      c += 0.13 * sin(p.y + wash.g * 7.0 + t * 0.1);
    } else if (id == 38) {
      c = mix(c, vec3(0.21, 0.46, 0.47), clamp(cell.b * 19.0, 0.0, 1.0));
    } else if (id == 39) {
      c.g += 0.22 * sin(0.16 * t + fleck.r);
    }
  }
  gl_FragColor = vec4(c, 1.0);
}
