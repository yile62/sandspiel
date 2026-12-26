// 从水格还原青、品红、黄三通道，浓色遮住水底，淡色透出水纹。
vec3 watercolor(vec4 cell, vec3 water) {
  vec2 ab = floor(cell.gb * 255.0 + 0.5);
  if (ab.y < 128.0) return water;
  float packedColor = floor(ab.x * 0.5) + floor((ab.y - 128.0) * 0.25) * 128.0;
  vec3 ink = mod(floor(packedColor / vec3(1.0, 16.0, 256.0)), 16.0) / 15.0;
  float amount = max(ink.x, max(ink.y, ink.z));
  vec3 color = 1.0 - ink / max(0.94, amount);
  return mix(water, color, smoothstep(0.0, 0.89, amount) * 0.94);
}
#pragma glslify: export(watercolor)
