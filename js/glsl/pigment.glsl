precision highp float;
uniform sampler2D data;
uniform sampler2D paper;
uniform sampler2D palette;
uniform float t;
uniform bool rich;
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
    if (rich) {
      // 赭石底上平铺石黄，起伏的细层理沿沙丘斜向延伸。
      float bank = p.y * 0.09 + p.x * 0.023 + wash.g * 0.75;
      vec3 bed = texture2D(paper, vec2(p.x * 0.016, bank) / 256.0).rgb;
      float sand = bed.g * 0.46 + value * 0.34 + bed.r * 0.20;
      c = mix(vec3(0.57, 0.235, 0.08), vec3(0.88, 0.5, 0.18), smoothstep(0.11, 0.49, sand));
      c = mix(c, vec3(1.0, 0.83, 0.52), smoothstep(0.45, 0.78, sand));
      c -= vec3(0.12, 0.14, 0.09) * (1.0 - smoothstep(0.01, 0.065, abs(bed.r - 0.37)));
    } else {
      c = mix(vec3(0.56, 0.31, 0.09), vec3(0.98, 0.79, 0.46), value);
    }
  } else if (id == 3) {
    // 水纹沿水平方向缓慢流动，冰块保留下方的冷青色。
    float ripple = texture2D(paper, vec2(p.x * 0.09 + t * 0.012, p.y * 0.69 + wash.g) / 256.0).b;
    if (rich) {
      // 横向水带先分石青和石绿，再叠入玩家调出的墨彩。
      float stroke = texture2D(paper, vec2(p.x * 0.027 - t * 0.004, p.y * 0.16 + wash.g) / 256.0).g;
      float light = stroke * 0.41 + ripple * 0.34 + wash.r * 0.25;
      c = mix(vec3(0.015, 0.14, 0.28), vec3(0.0, 0.46, 0.55), smoothstep(0.2, 0.58, light));
      c = mix(c, vec3(0.22, 0.82, 0.72), smoothstep(0.54, 0.83, light));
    } else {
      c = mix(vec3(0.02, 0.29, 0.38), vec3(0.55, 0.81, 0.78), value * 0.62 + ripple * 0.38);
    }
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
      if (rich) {
        float flame = cell.g * 0.55 + heat * 0.45;
        c = mix(vec3(0.76, 0.025, 0.012), vec3(1.0, 0.25, 0.025), smoothstep(0.27, 0.49, flame));
        c = mix(c, vec3(1.0, 0.95, 0.43), smoothstep(0.51, 0.76, flame));
      }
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
    if (rich) {
      // 褶皱背光面用青黛，向阳处薄扫石绿，折面随石脉转向。
      float slope = p.x - p.y * 0.45 + wash.r * 7.0;
      vec3 ridge = texture2D(paper, vec2(slope * 0.098, p.y * 0.033) / 256.0).rgb;
      float rock = ridge.r * 0.54 + wash.g * 0.32 + value * 0.14;
      c = mix(vec3(0.035, 0.07, 0.115), vec3(0.11, 0.28, 0.31), smoothstep(0.15, 0.46, rock));
      c = mix(c, vec3(0.38, 0.55, 0.49), smoothstep(0.49, 0.56, rock));
      c = mix(c, vec3(0.82, 0.81, 0.63), smoothstep(0.66, 0.82, rock));
    } else {
      c = mix(vec3(0.085, 0.14, 0.16), vec3(0.59, 0.63, 0.6), value);
    }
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
      if (rich) {
        c = mix(c * 0.78, vec3(0.91, 0.97, 0.94), smoothstep(0.56, 0.78, value));
        alpha = 0.36 + 0.52 * wash.r;
      }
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
  // 其余矿物、草木和扩展材料沿用图鉴色相，压实暗部，在颗粒上留出高光。
  if (rich && id != 2 && id != 3 && id != 6 && id != 13) {
    float tone = dot(c, vec3(0.27, 0.62, 0.11));
    c = mix(vec3(tone), c, 1.34) * 1.1 - 0.095;
    c += vec3(-0.012, 0.008, 0.04) * (1.0 - tone);
    c *= 0.83 + 0.3 * smoothstep(0.35, 0.62, value);
    if (id == 7 || id == 35) c += vec3(0.081, 0.035, 0.014);
    if (id == 11 || id == 33 || id == 34) c += vec3(0.01, 0.026, 0.035);
    if (id == 24 || id == 27) c = mix(c, vec3(0.68, 0.8, 0.9), 0.28);
    // 草灰的冷灰墨点与木炭、沙土分开，碎屑以底纸透白。
    if (id == 30) c = mix(vec3(0.19, 0.205, 0.24), vec3(0.78, 0.76, 0.69), value);
  }
  gl_FragColor = vec4(c, 1.0);
}
