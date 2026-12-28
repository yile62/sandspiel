// 先运行 npm run build，再运行 node build-offline.cjs [输出路径]。
const fs = require("node:fs");
const path = require("node:path");

const dist = path.join(__dirname, "dist");
const output = process.argv[2] || path.join(dist, "ink.html");
const files = fs.readdirSync(dist);
const read = (file, encoding = "utf8") =>
  fs.readFileSync(path.join(dist, file), encoding);

// 只保留游戏容器，不带入广告、统计、站点图标和外部字体。
const html = read("index.html");
const board = html
  .match(/<(?:div|main) id="background"[\s\S]*?(?=<\/body>)/)?.[0]
  ?.replace(/<(script|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
const main = files.find((file) => /^main\.[\da-f]+\.js$/.test(file));
const wasm = files.filter((file) => file.endsWith(".wasm"));
if (!board || !main || wasm.length !== 1) {
  throw new Error("游戏容器、入口脚本或引擎缺失，请先运行 npm run build。");
}

// 图鉴、画风和四季预览都随单文件带走，断网时不再请求外部图片。
const styles = read("styles.css").replace(
  /\/assets\/(ink-tools\.png|ink-seasons\.webp|ink-styles\.webp)/g,
  (_, file) =>
    "data:image/" +
    path.extname(file).slice(1) +
    ";base64," +
    read("assets/" + file, "base64")
);

// 先注册异步分块，最后运行入口，让 webpack 直接从内存加载游戏。
const chunks = files.filter((file) => /^\d+\.[\da-f]+\.js$/.test(file));
const scripts = [...chunks, main].map((file) => {
  let source = read(file).replace(/\/\/# sourceMappingURL=.*$/gm, "");
  if (file === main) {
    // 仅替换 webpack 的 WASM 请求，保留原有实例化流程和浏览器原生 fetch。
    const request = /\bfetch\([^()]*?\.module\.wasm["']\)/;
    if (!request.test(source)) {
      throw new Error("未找到 webpack 的 WASM 加载语句，请核对构建配置。");
    }
    const bytes = read(wasm[0], "base64");
    source = source.replace(
      request,
      `Promise.resolve(new Response(Uint8Array.from(atob("${bytes}"), c => c.charCodeAt(0)), {headers: {"Content-Type":"application/wasm"}}))`
    );
  }
  return `<script>${source.replace(/<\/script/gi, "<\\/script")}</script>`;
});

const licenses = [
  read("../LICENSE"),
  read("../js/fluid.js").split('"use strict";')[0],
  ...files
    .filter((file) => file.endsWith(".LICENSE.txt"))
    .map((file) => read(file)),
].join("\n");

const page = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:">
<title>墨里流沙</title>
<style>${styles}</style>
</head>
<body>
${board}
<script>window.inkOffline = true;</script>
${scripts.join("\n")}
<script type="text/plain" id="licenses">${licenses.replace(/<\/script/gi, "<\\/script")}</script>
</body>
</html>
`;
fs.writeFileSync(output, page);
console.log("已生成离线版", output);
