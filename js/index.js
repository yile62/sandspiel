import * as Sentry from "@sentry/browser";
import { Integrations } from "@sentry/tracing";
import { Wasm as WasmIntegration } from "@sentry/wasm";
import { boot, paintExample, paintPond } from "./boot";
if (!window.inkOffline && !window.location.host.startsWith("localhost")) {
  Sentry.init({
    dsn: "https://4bf8c3ab764f40569d573fc4021efe40@o40136.ingest.sentry.io/1331284",

    // Alternatively, use `process.env.npm_package_version` for a dynamic release version
    // if your build tool supports it.
    integrations: [new Integrations.BrowserTracing(), new WasmIntegration()],

    // Set tracesSampleRate to 1.0 to capture 100%
    // of transactions for performance monitoring.
    // We recommend adjusting this value in production
    tracesSampleRate: 0.01,
  });
}

import "./api";
import { Species, Universe } from "../crate/pkg";

import { startWebGL } from "./render";
import { fps } from "./fps";
import { finishStroke } from "./paint";
import {} from "./app";
import { startFluid } from "./fluid";
import * as wasm from "../crate/pkg/sandtable_bg.wasm";
import {
  lastWorld,
  writeWorld,
  keepDraft,
  saveWarning,
  checkRevision,
} from "./worlds";
import { createWeather, isThawing, stepWeather } from "./weather";
import { drawAtmosphere } from "./atmosphere";
import {
  createLife,
  editLife,
  lifeTools,
  removeTool,
  stepPlants,
} from "./ecology";
import { drawPlants } from "./botany";
import { stepTreeFire, treeTops } from "./treeFire";
import { drawAnimals, stepAnimals } from "./animals";
import { paints, paintWater } from "./paints";
import { setupChallenge, challengeProgress } from "./challenges";
import { setupSeason, stepLeaves, drawLeaves } from "./seasons";
import { createInkEffects } from "./inkEffects";
import {
  buildingTools,
  demolishTool,
  createBuildings,
  editBuilding,
  stepBuildings,
  drawBuildings,
  coverRoofs,
} from "./architecture";


const isBench = window.location.pathname === "/bench";
if (window.safari) {
  history.pushState(null, null, location.href);
  window.onpopstate = function (event) {
    history.go(1);
  };
}

function mobileAndTabletcheck() {
  var check = false;
  (function (a) {
    if (
      /(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino|android|ipad|playbook|silk/i.test(
        a
      ) ||
      /1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(
        a.substr(0, 4)
      )
    )
      check = true;
  })(navigator.userAgent || navigator.vendor || window.opera);
  return check;
}

if (mobileAndTabletcheck()) {
  window.onbeforeunload = function () {
    return true;
  };
}

if (!window.inkOffline && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/service-worker.js")
      .then((registration) => {
        console.log("SW registered: ", registration);
        fetch("index.html"); // refresh cache (?)
      })
      .catch((registrationError) => {
        console.log("SW registration failed: ", registrationError);
      });
  });
}

let width = 300;
let height = 300;
let universe;
let fluid;
let drawSand;
let saveTimer;
let firstChange;
export let pendingSave;
const canvas = document.getElementById("sand-canvas");
const background = document.getElementById("background");
const atmosphere = document.getElementById("atmosphere");
const plantCanvas = document.getElementById("plant-canvas");
const buildingCanvas = document.getElementById("building-canvas");
const lifeCanvas = document.getElementById("life-canvas");
let pastStates = [];
let freeGame = null;
let galleryGame = null;
let original = null;
let goalTicks = 0;
let life = createLife();
let buildings = [];
let night = 0;
const stepMs = 1000 / 60;
let lastStep = performance.now();
export let weather = createWeather();
let effects;

const renderLoop = (now = performance.now()) => {
  window.animationId = null;
  if (document.hidden) return;
  if (window.paused) {
    drawSand();
    return;
  }

  // 按每秒 60 步推进，容许帧时间戳有 0.1 毫秒的舍入误差。
  const due = Math.floor((now - lastStep + 0.1) / stepMs);
  if (due < 1) {
    requestRender();
    return;
  }
  // 每帧最多补一步，丢掉长时间卡顿的积压，保留不足一步的时间。
  lastStep += due * stepMs;
  const steps = Math.min(due, 2);
  const frame = drawSand.getFrame();
  fps.render();
  const rich = window.UI?.state.art === "rich" && !isBench;
  for (let step = 1; step <= steps; step++) {
    const active = weather.mode !== "off";
    // 换季或停风后，已离枝的落叶仍要落地或随水面起伏。
    const drifting =
      !!life.leaves &&
      (life.leaves.length > 0 || (weather.mode === "wind" && weather.season === 2));
    const living = life.plants.length || life.animals.length || drifting;
    // 天气、生态、特效与闯关每两个材料步更新一次。
    const advance =
      (rich || active || living || buildings.length || freeGame) &&
      (frame + step) % 2 === 0;
    const cells = (advance || buildings.length)
      ? new Uint8Array(wasm.memory.buffer, universe.cells(), width * height * 4)
      : null;
    const roof = buildings.length && coverRoofs(buildings, cells, height);
    try {
      if (advance) {
        const previousSnow = weather.snow;
        if (active) {
          stepWeather(weather, cells, width, height, universe.generation(), () =>
            treeTops(life, cells, width, height, weather.season)
          );
          night = drawAtmosphere(atmosphere, weather, width, height);
        }
        if (drifting) stepLeaves(cells, width, height, weather, life);
        // 特效仅读取材料，和落叶共用建筑底层。静水无浪时无需清空重绘。
        if (rich && !effects) effects = createInkEffects();
        const splashing = rich && effects.step(cells, width, height, weather.wind);
        if (buildings.length || drifting || splashing) {
          const changed =
            buildings.length &&
            stepBuildings(buildings, cells, width, height, universe.generation());
          const snowing = weather.snow !== previousSnow && weather.tick % 5 === 0;
          if (changed || weather.auto || snowing || drifting || splashing)
            drawVillage();
        }
        if (living || freeGame) {
          life.tick++;
          const fireChanged =
            life.plants.length > 0 &&
            stepTreeFire(life, cells, width, height, weather, universe.generation());
          const grow = life.tick % 5 === 0 && life.plants.length > 0;
          if (grow) stepPlants(life, cells, width, height, weather);
          if (life.animals.length)
            stepAnimals(life, cells, width, height, weather);
          // 风动与落花只提高笔触的刷新频率，植物仍按原来每五次更新生长。
          const swaying =
            rich &&
            life.plants.length &&
            (weather.wind ||
              (weather.season === 0 && life.plants.some((p) => p.kind === "peach")));
          drawLife(
            fireChanged || (swaying ? life.tick % 3 === 0 : grow),
            life.animals.length > 0
          );
          if (freeGame && life.tick % 5 === 0) checkGoal(cells);
        }
      }
      // 让原有冰块和天气使用同一套冻结条件。
      universe.set_thawing(isThawing(weather));
      universe.tick();
    } finally {
      // 渲染、保存和下一笔都只看到真实材料，拆除建筑也不会留下隐形墙。
      if (roof) {
        for (const i of roof) {
          if (cells[i] === Species.Wall) cells[i] = Species.Empty;
        }
      }
    }
    fluid.update(advance && active ? weather : null, step === steps);
    if (!rich) effects = null;
  }
  drawSand(steps);
  if (!window.paused) requestRender();
};
if (isBench) {
  universe = window.u;
  fluid = window.f;
  drawSand = window.r;
  canvas.height = canvas.width = 900;
  renderLoop();
} else {
  startGame().catch((error) => {
    // 设备无法建立绘图环境时，用明确提示代替无法点击的游戏界面。
    console.error(error);
    window.paused = true;
    const notice = document.createElement("p");
    notice.className = "menu";
    notice.setAttribute("role", "alert");
    notice.textContent =
      "沙盘启动失败。请使用支持 WebGL 的浏览器，开启硬件加速后重新加载。";
    background.replaceChildren(notice);
    background.inert = false;
  });
}

function reset(clearCells = true) {
  effects = null;
  fluid.reset();
  fluid.update();
  fluid.reset();
  fluid.update();

  if (clearCells) {
    universe.reset();
    life = createLife();
    buildings = [];
    // 清空后停止降水与自然事件，避免立刻重新填入材料。
    setWeather();
  }
}

document.addEventListener("keydown", function (event) {
  if (
    canEditCanvas(event) &&
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    event.key === "z"
  ) {
    event.preventDefault();
    undo();
  }
});

document.addEventListener("paste", function (event) {
  if (freeGame || !canEditCanvas(event)) return;
  const text = event.clipboardData?.getData("text/plain");
  if (text?.includes("<svg")) {
    event.preventDefault();
    window.UI.loadSVG(text);
  }
});

if (!window.inkOffline) {
  (window.adsbygoogle = window.adsbygoogle || []).push({});
}
export { canvas, width, height, universe, reset, drawSand };

// 先恢复上一次的地图，再启动模拟，避免开场动画覆盖存档。
async function startGame() {
  background.inert = true;
  // 直接打开画廊等页面时也要恢复其下方的本地画布，分享链接除外。
  const local =
    window.inkOffline ||
    (location.pathname !== "/school" &&
      (location.pathname !== "/" || !location.hash));
  const recovering = local && history.state?.inkDraft;
  const record = local ? await lastWorld() : null;
  changeWorld(record?.width || 300, record);
  // 直达画廊时等本地存档恢复完再暂停，关闭后沿用原来的播放状态。
  if (
    !window.inkOffline &&
    location.pathname !== "/" &&
    location.pathname !== "/school"
  ) {
    window.UI.localPaused = window.paused;
    window.UI.pause();
  }
  // 暂停中的地图没有定时写入，恢复的最后一笔也应及时落盘。
  if (recovering && record) saveProgress();
  if (!record && !window.inkOffline) boot(width, height);
  background.inert = false;
  requestRender();
  canvas.addEventListener("webglcontextrestored", requestRender);

  // 笔画结束时由绘制层保存，模拟中定时保存，切到后台立即保存。
  window.setInterval(() => {
    if (!document.hidden && !window.paused) saveProgress();
  }, 12000);
  document.addEventListener("visibilitychange", async () => {
    resetClock();
    if (document.hidden) {
      finishStroke();
      saveProgress();
    } else {
      requestRender();
      await pendingSave;
      await checkRevision(width);
      const warning = saveWarning(width);
      if (warning !== window.UI.state.saveWarning)
        window.UI.setState({ saveWarning: warning });
    }
  });
  window.addEventListener("pagehide", () => {
    finishStroke();
    if (saveTimer || !document.hidden) saveProgress();
  });
  window.addEventListener("beforeunload", () => {
    finishStroke();
    if (saveTimer) saveProgress();
    keepDraft();
  });
}

export function changeWorld(nextWidth, record, level = null) {
  // 按住画布时也可能用键盘切图，先停笔，避免持续落笔画到另一张地图。
  finishStroke();
  const previous = universe;
  const returning =
    record &&
    (record === freeGame || record === galleryGame || record === original);
  const tryingExample = !!original && record !== original;
  width = nextWidth;
  height = width === 600 ? 450 : 300;
  universe = returning ? record.world : Universe.new(width, height);
  window.u = universe;
  if (previous || record) window.stopboot = true;

  // 两种地图保持相同的输出高度，横向多出的格子可单独落笔。
  canvas.height = 900;
  canvas.width = width === 600 ? 1200 : 900;
  atmosphere.width = canvas.width;
  atmosphere.height = canvas.height;
  for (const layer of [buildingCanvas, plantCanvas, lifeCanvas]) {
    layer.width = canvas.width;
    layer.height = canvas.height;
  }
  pastStates = returning ? record.history : [];
  effects = returning ? record.effects : null;
  goalTicks = 0;
  life = createLife(record?.life, width, height);
  buildings = createBuildings(record?.buildings, width, height);
  setWeather(record?.weather);
  background.style.setProperty("--aspect", width / height);
  if (previous) {
    fluid.setUniverse(universe);
    // 从关卡或画廊返回时，让水纹和火光与暂停的浪花、火星停在同一帧。
    drawSand.setUniverse(universe, returning ? record.frame : 0);
    // 闯关、查看分享和试画时保留原画的引擎和撤销记录，只释放临时画布。
    if (
      previous !== freeGame?.world &&
      previous !== galleryGame?.world &&
      previous !== original?.world
    )
      previous.free();
  } else {
    fluid = startFluid({ universe });
    drawSand = startWebGL({ canvas, universe, night: () => night });
  }

  const winds = new Uint8Array(
    wasm.memory.buffer,
    universe.winds(),
    width * height * 4
  );
  if (returning) {
    if (record.smoke) fluid.restoreSmoke(record.smoke);
  } else if (record) {
    winds.set(record.winds);
    new Uint8Array(
      wasm.memory.buffer,
      universe.cells(),
      record.cells.length
    ).set(record.cells);
    universe.set_generation(record.generation);
    if (record.smoke) fluid.restoreSmoke(record.smoke);
  } else {
    // 零风速在引擎内以 126 表示，避免第一帧把刚画好的山石吹偏。
    for (let i = 0; i < winds.length; i += 4) winds[i] = winds[i + 1] = 126;
    if (level) {
      const cells = new Uint8Array(
        wasm.memory.buffer,
        universe.cells(),
        width * height * 4
      );
      setupChallenge(level, cells, life);
      drawLife();
    } else if (!galleryGame && !tryingExample && (window.inkOffline || previous))
      paintExample(universe);
  }
  const { wasPaused, paused, art, selectedElement, size } = window.UI.state;
  window.paused =
    level || tryingExample
      ? false
      : record?.paused ?? (previous ? wasPaused : paused);
  const first = level?.tools[0];
  const lifeTool = tryingExample ? window.UI.state.lifeTool : record?.lifeTool;
  window.UI.setState({
    challenge: level,
    tryingExample,
    saveWarning: saveWarning(width),
    goalText: "",
    won: false,
    mapWidth: width,
    viewId: window.UI.state.viewId + 1,
    paused: window.paused,
    art: record?.art ?? art,
    size: level ? (level.id === "fire" ? 4 : 3) : record?.size ?? size,
    selectedElement:
      typeof first === "number"
        ? first
        : record?.selectedElement ?? selectedElement,
    lifeTool:
      typeof first === "string"
        ? first
        : [...lifeTools, removeTool, ...buildingTools, demolishTool].find(
            (item) => item.id === lifeTool
          )?.id || null,
    panel: null,
    currentSubmission: null,
    preview: null,
  });
  drawSand();
  resetClock();
}

export function scheduleSave() {
  if (original || freeGame) return;
  // 合并连续笔画。持续绘制时也定期保存，离开页面前再补上最后一笔。
  const now = performance.now();
  if (!saveTimer) firstChange = now;
  clearTimeout(saveTimer);
  const delay = Math.min(350, firstChange + 1500 - now);
  saveTimer = setTimeout(() => saveProgress(), delay);
}

export function saveProgress(slot, expectedTime, source = location) {
  // 手动另存不替代尚未写入的自动档，尤其要保留故障期间的最后一笔。
  if (!slot) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  const state = window.UI.state;
  // 画廊作品沿用原有分享格式，不能自动覆盖本地的创作。
  if (
    isBench ||
    freeGame ||
    original ||
    state.challenge ||
    !universe ||
    (!slot && saveWarning(width) === "conflict") ||
    (!window.inkOffline &&
      (source.hash ||
        source.pathname !== "/" ||
        state.currentSubmission ||
        state.restoringLocal))
  )
    return;
  const saving = writeWorld(
    universe,
    {
      paused:
        state.panel || state.submissionMenuOpen
          ? state.wasPaused
          : state.paused,
      // 旧版本仍可按原来的像素开关读档，画风不占用任何材料字节。
      pixel: state.art === "pixel",
      art: state.art,
      size: state.size,
      selectedElement: state.selectedElement,
      smoke: slot ? fluid.saveSmoke() : null,
      weather: savedWeather(),
      life:
        life.plants.length || life.animals.length || life.leaves
          ? createLife(life, width, height)
          : null,
      lifeTool: state.lifeTool,
      buildings: createBuildings(buildings, width, height),
    },
    slot,
    expectedTime
  );
  if (slot) return saving;
  // 后台写入失败也保留提醒，等本次保存完成后再允许切图。
  pendingSave = saving.then((result) => {
    const warning = saveWarning(width);
    if (window.UI.state.saveWarning !== warning)
      window.UI.setState({ saveWarning: warning });
    return result;
  });
  return pendingSave;
}

// 切图、读档和暂停中更改天气时也要同步更新预览。
export function setWeather(settings) {
  weather = createWeather(settings, width, height);
  night = drawAtmosphere(atmosphere, weather, width, height);
  drawVillage();
  drawLife();
  // 天色影响沙盘明暗。清空、撤销和切图也会从这里恢复天气。
  requestRender();
  window.UI.setState({ weatherOn: weather.mode !== "off", lifeNotice: "" });
}

// 与引擎的 50 步撤销同步，植物、动物及空中的水都恢复到落笔前。
export function remember(clear = false) {
  if (clear) {
    universe.flush_undos();
    pastStates.length = 0;
  }
  universe.push_undo();
  pastStates.push({
    weather: savedWeather(),
    life: createLife(life, width, height),
    buildings: createBuildings(buildings, width, height),
  });
  if (pastStates.length > 50) pastStates.shift();
}

export function undo() {
  // 读档后没有历史记录，不能清掉当前烟雾或重置通关进度。
  if (!pastStates.length) return returnOriginal();
  goalTicks = 0;
  if (freeGame) window.UI.setState({ won: false, goalText: "" });
  reset(false);
  universe.pop_undo();
  const previous = pastStates.pop();
  life = previous.life;
  buildings = previous.buildings;
  setWeather(previous.weather);
  if (previous.smoke) fluid.restoreSmoke(previous.smoke);
  if (previous.restorePause) window.UI.pause();
  scheduleSave();
}

// 搜索、登录、发布和其他弹窗中的粘贴与撤销只交给当前控件。
function canEditCanvas(event) {
  if (!universe || !canvas.isConnected || event.defaultPrevented) return false;
  if (
    event.target.isContentEditable ||
    event.target.closest?.("input,textarea,select")
  )
    return false;
  const { panel, submissionMenuOpen, restoringLocal, currentSubmission } =
    window.UI.state;
  return (
    !panel &&
    !submissionMenuOpen &&
    (!restoringLocal || currentSubmission) &&
    (window.inkOffline || location.pathname === "/")
  );
}

// 关闭天气只暂停水循环，存档和撤销仍要保留空中的水。
function savedWeather() {
  if (
    weather.mode === "off" &&
    !weather.moisture &&
    !weather.vapor.length &&
    !weather.drops.length
  )
    return null;
  return createWeather(weather, width, height);
}

// 两层共用材料坐标，各自按更新频率绘制。读档或撤销时也清掉旧画面。
function drawLife(plants = true, animals = true) {
  if (plants) {
    const ctx = plantCanvas.getContext("2d");
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (life.plants.length)
      drawPlants(ctx, life, weather, window.UI.state.art === "rich");
  }
  if (animals) {
    const ctx = lifeCanvas.getContext("2d");
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (life.animals.length)
      drawAnimals(ctx, life, weather, window.UI.state.art === "rich");
  }
}

export function placeLife(x, y) {
  const kind = window.UI.state.lifeTool;
  const building =
    kind === "demolish" || buildingTools.some((item) => item.id === kind);
  const draft = building
    ? createBuildings(buildings, width, height)
    : createLife(life, width, height);
  const cells = new Uint8Array(
    wasm.memory.buffer,
    universe.cells(),
    width * height * 4
  );
  const error = building
    ? editBuilding(
        draft,
        kind === "demolish" ? "remove" : kind,
        x,
        y,
        cells,
        width,
        height
      )
    : editLife(draft, kind, x, y, cells, width, height);
  if (error) {
    window.UI.setState({
      lifeNotice: building || kind === "remove" ? error : "未放置。" + error,
    });
    return;
  }
  remember();
  if (building) {
    buildings = draft;
    drawVillage();
  } else {
    life = draft;
    drawLife();
  }
  window.UI.setState({
    lifeNotice:
      window.paused && !building && kind !== "remove"
        ? "已放置，点「继续」观察变化。"
        : "",
  });
  scheduleSave();
}

export function showPond(scene) {
  window.stopboot = true;
  finishStroke();
  const { panel, wasPaused, currentSubmission } = window.UI.state;
  const paused = panel ? wasPaused : window.paused;
  if (currentSubmission) {
    // 分享页本身就是临时画布，继续沿用它的撤销记录。
    resetWithUndo(paused);
  } else {
    // 连续切换画例只保留第一幅原画。试画期间不写入原地图的自动档。
    if (!original) {
      saveProgress();
      original = captureWorld(paused);
    }
    changeWorld(width);
  }
  if (scene === "classic") {
    paintExample(universe);
    window.UI.play();
    return;
  }
  const cells = new Uint8Array(
    wasm.memory.buffer,
    universe.cells(),
    width * height * 4
  );
  life = paintPond(cells, width, height);
  let settings = { mode: "cycle", season: 0, time: 0.52, auto: false };
  if (scene === "village") {
    // 两岸让出屋基，桥、水车和池水仍能继续互动。
    life.plants = life.plants.filter(
      (p) =>
        p.kind === "bamboo" ||
        (width === 600 && p.kind === "lotus" && p.seed === 14)
    );
    for (const [kind, x, y] of [
      ["pavilion", 72, 185],
      ["tower", 260, 132],
      ["bridge", 140, 192],
      ["wheel", 206, 192],
    ]) {
      editBuilding(
        buildings,
        kind,
        Math.round((x * width) / 300),
        Math.round((y * height) / 300),
        cells,
        width,
        height
      );
    }
    // 填平屋基下的悬空处，在拱桥两端砌入浅水桥墩，保留中央航道。
    for (const { kind, x, y } of buildings) {
      if (kind === "wheel") continue;
      const bridge = kind === "bridge";
      const span = bridge ? 42 : 18;
      for (let dx = -span; dx <= span; dx++) {
        if (bridge && Math.abs(dx) < 31) continue;
        for (
          let row = y;
          row < Math.min(height, y + (bridge ? 7 : 48));
          row++
        ) {
          const i = ((x + dx) * height + row) * 4;
          if (cells[i] !== Species.Empty && cells[i] !== Species.Water) break;
          cells[i] = Species.Brick;
          cells[i + 1] = 120;
          cells[i + 2] = 0;
        }
      }
    }
  } else if (scene === "ink") {
    // 一池四色，载入后可继续添墨或洗色。
    for (const [x, y, id] of [
      [0.42, 0.7, 0],
      [0.5, 0.73, 5],
      [0.55, 0.77, 2],
      [0.63, 0.7, 3],
    ]) {
      paintWater(
        cells,
        width,
        height,
        Math.round(x * width),
        Math.round(y * height),
        Math.round(height * 0.115),
        paints[id]
      );
    }
  } else {
    settings = setupSeason(scene, cells, width, height, life, buildings);
  }
  setWeather(settings);
  window.UI.play();
}

function drawVillage() {
  const rich = window.UI.state.art === "rich";
  const ctx = buildingCanvas.getContext("2d");
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  // 落叶贴着水面，先画叶片再画桥墩，叶子只能从桥洞里看到。
  if (rich && effects) effects.draw(ctx);
  if (life.leaves) drawLeaves(ctx, life, rich);
  if (buildings.length) drawBuildings(ctx, buildings, weather, rich);
}

// 首次进关时保存自由创作。重试、换关和刷新都不能把关卡写入本地地图。
export function startChallenge(level) {
  if (!freeGame) {
    saveProgress();
    const state = window.UI.state;
    freeGame = captureWorld(state.panel ? state.wasPaused : state.paused);
  }
  changeWorld(300, null, level);
}

export function exitChallenge() {
  if (!freeGame) return;
  changeWorld(freeGame.world.width(), freeGame);
  freeGame = null;
}

function checkGoal(cells) {
  const { challenge, won, goalText } = window.UI.state;
  if (!challenge || won) return;
  const { done, text } = challengeProgress(challenge, cells, life);
  // 连续一秒达标才算完成，避免把经过池子的浪花或短暂熄灭的火苗算作胜利。
  goalTicks = done ? goalTicks + 5 : 0;
  if (goalTicks >= 30) {
    window.UI.setState({ goalText: text, won: true });
  } else if (text !== goalText) window.UI.setState({ goalText: text });
}

// 烟雾不在材料格里。只在替换整幅画时回读，有烟雾才占用撤销空间。
export function resetWithUndo(restorePause = false) {
  finishStroke();
  remember();
  const previous = pastStates[pastStates.length - 1];
  previous.restorePause = restorePause;
  const smoke = fluid.saveSmoke();
  for (let i = 0; i < smoke.length; i += 4) {
    if (smoke[i] || smoke[i + 1] || smoke[i + 2]) {
      previous.smoke = smoke;
      break;
    }
  }
  reset();
}

// 自动档不保存撤销历史和烟雾。同页往返时直接保留原画，避免读到其他页面的新存档。
function captureWorld(paused) {
  const { size, art, selectedElement, lifeTool } = window.UI.state;
  return {
    world: universe,
    history: pastStates,
    life,
    buildings,
    weather,
    smoke: fluid.saveSmoke(),
    paused,
    size,
    art,
    frame: drawSand.getFrame(),
    effects,
    selectedElement,
    lifeTool,
  };
}

export function openSharedWorld(cells, localPaused) {
  window.stopboot = true;
  // 直达分享链接没有本地画布。连续查看多幅作品也只保留第一份原画。
  if (localPaused !== undefined && !galleryGame) {
    galleryGame = captureWorld(localPaused);
    changeWorld(300);
  } else {
    reset();
  }
  new Uint8Array(wasm.memory.buffer, universe.cells(), cells.length).set(cells);
  remember(true);
  requestRender();
}

export function restoreGalleryWorld() {
  if (!galleryGame) return;
  changeWorld(galleryGame.world.width(), galleryGame);
  galleryGame = null;
}

// 枝叶在播放时隔帧绘制。暂停、导出和换画风都用当前时刻重画，不推进模拟。
export function refreshArtwork() {
  if (!fluid || isBench) return;
  fluid.displayScreen();
  drawVillage();
  drawLife();
  requestRender();
}

// 播放时连续绘制，暂停时只响应修改。同一帧的多个落笔点共用一次上传。
export function requestRender() {
  if (drawSand && window.animationId == null)
    window.animationId = requestAnimationFrame(renderLoop);
}

// 切图、恢复播放或回到前台时从此刻计时，跳过停下的时间。
export function resetClock() {
  lastStep = performance.now();
}

export function returnOriginal() {
  if (!original) return;
  changeWorld(original.world.width(), original);
  original = null;
}

export function keepExample() {
  if (!original) return;
  const message = saveWarning(width)
    ? "原画尚未保存，替换后无法恢复。仍要用作新画吗？"
    : "用这幅画替换原画和它的撤销记录？";
  if (!window.confirm(message)) return;
  finishStroke();
  original.world.free();
  original = null;
  window.UI.setState({ tryingExample: false }, () => saveProgress());
}
