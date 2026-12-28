import React from "react";
import { Link } from "react-router-dom";
import * as Sentry from "@sentry/browser";

import * as wasm from "../../crate/pkg/sandtable_bg.wasm";
import { Species } from "../../crate/pkg/sandtable";
const memory = wasm.memory;

import {
  height,
  universe,
  width,
  resetWithUndo,
  openSharedWorld,
  restoreGalleryWorld,
  drawSand,
  refreshArtwork,
  requestRender,
  resetClock,
  scheduleSave,
  saveProgress,
  changeWorld,
  weather,
  setWeather,
  remember,
  undo,
  showPond,
  returnOriginal,
  keepExample,
  startChallenge,
  exitChallenge,
} from "../index.js";
import { challenges } from "../challenges";
import { finishStroke } from "../paint";
import { snapshot } from "../render.js";
import { functions, storage } from "../api.js";
import SignInButton from "./signinButton.js";
import { svgToImageData, rgbaToSpecies } from "../convertSVG";
import { fetchVotedIds } from "../votes.js";

import Menu from "./menu";
import Info from "./info";
import { lastWorld, unknownMaterial } from "../worlds";
import { materials } from "./materials";
import { extraMaterials } from "./extraMaterials";
import { lifeTools, removeTool } from "../ecology";
import { paints } from "../paints";
import { buildingTools, demolishTool } from "../architecture";
import Viewport from "./viewport";
import WorldPanel from "./worldPanel";
import WeatherPanel from "./weatherPanel";

window.species = Species;
let sizeMap = [1, 3, 7, 19, 39];
const scenes = [
  ["spring", "春 · 春塘桃花", "left top"],
  ["summer", "夏 · 荷塘流萤", "right top"],
  ["autumn", "秋 · 风过溪桥", "left bottom"],
  ["winter", "冬 · 雪落松亭", "right bottom"],
];
const styles = [
  ["light", "淡彩水墨"],
  ["rich", "重彩水墨"],
  ["pixel", "原始像素"],
];

// 共用同一块工具区，标签切换不会改变画布大小。
const groups = [
  { id: "elements", name: "元素", tools: materials, prefix: "", style: "" },
  {
    id: "more-materials",
    name: "扩展",
    tools: extraMaterials,
    prefix: "material-",
    style: "extended",
  },
  {
    id: "paints",
    name: "墨彩",
    tools: paints,
    prefix: "paint-",
    style: "paints",
  },
  {
    id: "ecology",
    name: "生态",
    tools: lifeTools,
    prefix: "life-",
    style: "ecology",
    remove: removeTool,
  },
  {
    id: "buildings",
    name: "建筑",
    tools: buildingTools,
    prefix: "building-",
    style: "ecology",
    remove: demolishTool,
  },
];

class Index extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      submissionMenuOpen: false,
      paused: false,
      submitting: false,
      mapWidth: 300,
      tryingExample: false,
      saveWarning: "",
      viewId: 0,
      weatherOn: false,
      switching: false,
      challenge: null,
      won: false,
      goalText: "",
      panel: null,
      art: "rich",
      size: 2,
      dataURL: {},
      currentSubmission: null,
      restoringLocal: false,
      selectedElement: Species.Water,
      lifeTool: null,
      lifeNotice: "",
    };
    window.UI = this;
  }

  componentDidMount() {
    if (window.inkOffline) return;
    if (this.props.location.pathname === "/" && this.props.location.hash)
      this.load();
    this.unregisterAuthObserver = firebase.auth().onAuthStateChanged((user) => {
      const { currentSubmission } = this.state;
      if (!currentSubmission) return;
      // 退出或切换账号后，不能沿用上个账号的点赞状态。
      this.setState({
        currentSubmission: { ...currentSubmission, liked: false },
      });
      if (user) this.checkLiked(currentSubmission.id);
    });
  }

  componentWillUnmount() {
    if (this.unregisterAuthObserver) {
      this.unregisterAuthObserver();
    }
  }

  // Marks the loaded submission as liked if the signed-in user already voted.
  checkLiked(id) {
    const { currentUser } = firebase.auth();
    fetchVotedIds([id]).then((voted) => {
      if (firebase.auth().currentUser !== currentUser) return;
      const { currentSubmission } = this.state;
      if (voted.has(id) && currentSubmission && currentSubmission.id === id) {
        this.setState({
          currentSubmission: { ...currentSubmission, liked: true },
        });
      }
    });
  }

  componentDidUpdate(prevProps, prevState) {
    if (prevState.art !== this.state.art) refreshArtwork();
    const previous = prevProps.location;
    const { location } = this.props;
    // 下载分享图或恢复本地档时，画布仍显示上一帧，暂不接收鼠标和触摸。
    if (
      prevState.restoringLocal !== this.state.restoringLocal ||
      prevState.currentSubmission !== this.state.currentSubmission
    ) {
      document.querySelector(".stage").inert =
        this.state.restoringLocal && !this.state.currentSubmission;
    }
    if (window.inkOffline || previous === location) return;
    finishStroke();
    // 前进、后退不会触发链接点击。按离开前的地址保存最后一笔，再暂停画布。
    if (
      previous.pathname === "/" &&
      !previous.hash &&
      (location.pathname !== "/" || location.hash)
    ) {
      saveProgress(undefined, undefined, previous);
      this.localPaused =
        this.state.panel || this.state.submissionMenuOpen
          ? this.state.wasPaused
          : this.state.paused;
    }
    this.load();
  }
  togglePause() {
    if (this.state.paused) this.play();
    else this.pause();
    scheduleSave();
  }
  play() {
    if (window.paused) resetClock();
    window.paused = false;
    this.setState({ paused: false });
    requestRender();
  }
  pause() {
    if (!window.paused) refreshArtwork();
    window.paused = true;
    this.setState({ paused: true });
  }

  setSize(event, size) {
    event.preventDefault();
    this.setState({ size }, scheduleSave);
  }
  reset() {
    if (window.confirm("确定清空画布吗？")) {
      // 防止开场动画将材料重新撒回刚清空的画布。
      window.stopboot = true;
      // 清空分享作品只影响这份临时画布，保留分享标记以隔离本地自动档。
      resetWithUndo();
      scheduleSave();
    }
  }
  menu() {
    this.setState({ submissionMenuOpen: true, wasPaused: this.state.paused });
    this.pause();
  }

  closeMenu() {
    // 发布结束后恢复打开菜单前的播放状态。
    if (!this.state.wasPaused) this.play();
    this.setState({ submissionMenuOpen: false });
  }
  upload() {
    const cells = new Uint8Array(
      memory.buffer,
      universe.cells(),
      width * height * 4
    );

    // 旧画廊不能识别扩展材料，也不应静默删掉这些材料再发布。
    for (let i = 0; i < cells.length; i += 4) {
      if (unknownMaterial(cells, i, 19)) {
        window.alert(
          "画廊暂不支持扩展材料。请点「保存」导出图片或存入本地地图。"
        );
        return;
      }
    }
    let dataURL = snapshot(universe);
    // Create canvas
    let canvas = document.createElement("canvas"),
      context = canvas.getContext("2d"),
      imgData = context.createImageData(width, height);

    canvas.height = height;
    canvas.width = width;

    // fill imgData with data from cells
    // transpose for historical compatability
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        let cell_index = (y + x * height) * 4;
        let img_index = (x + y * width) * 4;
        for (var i = 0; i < 4; i++) {
          if (i % 4 == 3) {
            imgData.data[img_index + i] = 255;
          } else {
            imgData.data[img_index + i] = cells[cell_index + i];
          }
        }
      }
    }
    // put data to context at (0, 0)
    context.putImageData(imgData, 0, 0);

    let cellData = canvas.toDataURL("image/png");

    this.setState({ title: "", data: { dataURL, cells: cellData } });
    this.menu();
  }
  rateLimited() {
    if (this.recentPosts().length >= 3) {
      Sentry.captureMessage("RATELIMIT");
      return true;
    }
    return false;
  }
  submit() {
    if (this.state.submitting || this.rateLimited()) return;
    let { title = "", data, currentSubmission } = this.state;

    let { dataURL, cells } = data;
    let { currentUser } = firebase.auth();
    if (!currentUser) {
      window.alert("请先登录再发布作品。");
      return;
    }
    title = title.replace(
      "[profile]",
      `https://sandspiel.club/browse/search/?user=${currentUser.uid}`
    );

    let payload = {
      title,
      image: dataURL,
      parent_id: currentSubmission?.data?.id,
      cells,
    };

    const errorMessages = {
      202: "这幅作品已经发布过了。",
      301: "请先验证邮箱再发布。",
      302: "当前网络今天发布的作品过多，请稍后再试。",
      400: "作品校验失败，请重新上传。",
      401: "此账号已被禁止发布作品。",
      418: "请更换作品标题。",
      429: "发布过于频繁，请过几分钟再试。",
    };

    this.setState({ submitting: true });
    currentUser
      .getIdToken()
      .then((token) =>
        fetch(functions._url("api/creations"), {
          method: "POST",
          body: JSON.stringify(payload), // data can be `string` or {object}!
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
        })
      )
      .then((res) => {
        // 服务端以 202 表示已存在，不能当作新发布或占用次数。
        if (!res.ok || res.status === 202) {
          throw new Error(
            errorMessages[res.status] ||
              `上传失败（HTTP ${res.status}），请重试。`
          );
        }
        return res.json();
      })
      .then(() => {
        // 发布已经成功。本地空间不足时仅在当前页面计数，避免误报失败和重复上传。
        const posts = [...this.recentPosts(), Date.now()];
        try {
          localStorage.setItem("postList", JSON.stringify(posts));
          this.sessionPosts = null;
        } catch {
          this.sessionPosts = posts;
        }
        this.setState({ submitting: false });
        if (this.state.submissionMenuOpen && this.state.data === data)
          this.closeMenu();
      })
      .catch((error) => {
        console.error("Error:", error);
        window.alert(error.message || "上传失败，请重试。");
        this.setState({ submitting: false });
      });
  }

  async loadSVG(svgString) {
    const target = universe;
    let imgData;
    try {
      imgData = await svgToImageData(svgString, width, height);
    } catch {
      window.alert("无法读取 SVG，请检查图形内容。原画已保留。");
      return;
    }
    if (
      target !== universe ||
      this.state.panel ||
      this.state.submissionMenuOpen
    )
      return;
    if (
      !window.confirm("导入这幅 SVG 并替换当前画布吗？可用「撤销」恢复原画。")
    )
      return;

    // 复制历史记录可能扩展模拟内存，保留原画和天气后再获取写入位置。
    resetWithUndo();
    window.stopboot = true;
    const cellsData = new Uint8Array(
      memory.buffer,
      universe.cells(),
      width * height * 4
    );

    for (let i = 0, len = width * height * 4; i < len; i += 4) {
      const species = rgbaToSpecies(
        imgData.data[i],
        imgData.data[i + 1],
        imgData.data[i + 2],
        imgData.data[i + 3]
      );
      cellsData[i] = species; // should be 0 to 19
      cellsData[i + 1] = Math.floor(100 + Math.random() * 50); // register A
      cellsData[i + 2] = 0; // register B
      cellsData[i + 3] = 0; // clock
    }
    this.pause();
    requestRender();
    scheduleSave();
  }

  async load() {
    const { location, history } = this.props;
    if (window.inkOffline || this.loadLocation === location) return;
    this.loadLocation = location;
    if (this.state.challenge || this.state.tryingExample) {
      if (this.state.challenge) exitChallenge();
      else returnOriginal();
      // 后退离开关卡或画例时，以自由画布的暂停状态为准。
      this.localPaused = window.paused;
    }
    // 浏览器后退也会切图，不能让原页面的操作面板作用到下一幅作品。
    if (this.state.panel || this.state.submissionMenuOpen)
      this.setState({ panel: null, preview: null, submissionMenuOpen: false });
    if (location.pathname !== "/") {
      this.pause();
      return;
    }
    const id = location.hash.slice(1);
    if (!id) {
      if (this.localPaused !== undefined) {
        restoreGalleryWorld();
        if (this.localPaused) this.pause();
        else this.play();
        this.localPaused = undefined;
        this.setState({ restoringLocal: false, currentSubmission: null });
        return;
      }
      // 直达分享链接也可能有本地进度。恢复完成前禁止把作品写进本地地图。
      if (!this.state.restoringLocal) return;
      const record = await lastWorld();
      if (this.props.location !== location) return;
      changeWorld(record?.width || 300, record);
      this.setState({ restoringLocal: false });
      return;
    }
    this.pause();
    this.setState({ restoringLocal: true, currentSubmission: null });
    try {
      const response = await fetch(functions._url(`api/creations/${id}`));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data?.id || typeof data.id !== "string")
        throw new Error("submission not found");
      if (typeof data.title !== "string") data.title = "";
      if (this.props.location !== location) return;
      const url = await storage
        .refFromURL(
          `gs://sandtable-8d0f7.appspot.com/creations/${data.id}.data.png`
        )
        .getDownloadURL();
      if (this.props.location !== location) return;
      const image = await fetch(url);
      if (!image.ok) throw new Error(`HTTP ${image.status}`);
      const img = new Image();
      img.src = URL.createObjectURL(await image.blob());
      try {
        await img.decode();
      } finally {
        URL.revokeObjectURL(img.src);
      }

      // 只接收当前页面的完整方形作品，迟到的下载不能覆盖新图。
      if (this.props.location !== location) return;
      if (img.naturalWidth !== 300 || img.naturalHeight !== 300)
        throw new Error("invalid image size");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 300;
      const ctx = canvas.getContext("2d");
      // 旧作品按行保存，读回时转为引擎使用的列顺序。
      ctx.setTransform(0, 1, 1, 0, 0, 0);
      ctx.drawImage(img, 0, 0);
      const cells = ctx.getImageData(0, 0, 300, 300).data;
      // 分享图也要校验材料和复制来源，整张检查通过后再替换本地画布。
      for (let i = 0; i < cells.length; i += 4) {
        if (unknownMaterial(cells, i, 19)) throw new Error("invalid material");
      }
      openSharedWorld(cells, this.localPaused);
      this.pause();
      this.setState({
        currentSubmission: { id, data },
        lifeTool: null,
        selectedElement:
          this.state.selectedElement > 19
            ? Species.Water
            : this.state.selectedElement,
      });
      this.checkLiked(id);
    } catch (error) {
      if (this.props.location !== location) return;
      window.alert("作品加载失败，将返回本地地图。");
      history.replace("/");
    }
  }
  incScore() {
    let { currentSubmission } = this.state;
    if (!currentSubmission || currentSubmission.liked) return;
    let { id } = currentSubmission;
    const { currentUser } = firebase.auth();
    if (!currentUser) {
      window.alert("请先登录再点赞。");
      return;
    }
    if (!currentUser.emailVerified) {
      window.alert(`请先验证邮箱 ${currentUser.email} 再点赞。`);
      return;
    }
    // 同一作品在等待响应时不重复提交，旧账号的响应不能改动当前作品。
    if (this.voting === currentSubmission) return;
    this.voting = currentSubmission;
    currentUser
      .getIdToken()
      .then((token) =>
        fetch(functions._url(`api/creations/${id}/vote`), {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
        })
      )
      .then((res) => {
        if (firebase.auth().currentUser !== currentUser) return null;
        if (res.status === 301) {
          // already voted: just reflect that
          if (this.state.currentSubmission?.id === id) {
            this.setState({
              currentSubmission: {
                ...this.state.currentSubmission,
                liked: true,
              },
            });
          }
          return null;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (
          data &&
          firebase.auth().currentUser === currentUser &&
          this.state.currentSubmission?.id === id
        ) {
          this.setState({
            currentSubmission: {
              ...this.state.currentSubmission,
              data,
              liked: true,
            },
          });
        }
      })
      .catch((e) => {
        console.error(e);
      })
      .finally(() => {
        if (this.voting === currentSubmission) this.voting = null;
      });
  }

  render() {
    let { size, paused, selectedElement, currentSubmission } = this.state;
    const { art, panel, mapWidth, switching } = this.state;
    const { tryingExample, saveWarning } = this.state;
    const loading = this.state.restoringLocal && !currentSubmission;
    const { lifeTool, lifeNotice } = this.state;
    const { challenge, won, goalText } = this.state;
    const next = challenge && challenges[challenges.indexOf(challenge) + 1];
    const selection = lifeTool || selectedElement;
    const group = groups.find(
      (g) =>
        g.remove?.id === selection || g.tools.some((t) => t.id === selection)
    );
    const { tools, name: category, prefix, remove } = group;
    const current = tools.find((t) => t.id === selection) || remove;
    // 关卡只给解题需要的工具，不能通过切换图鉴换入额外材料。
    const available = challenge
      ? challenge.tools.map((id) =>
          (typeof id === "string" ? lifeTools : materials).find(
            (item) => item.id === id
          )
        )
      : tools;
    const community =
      !challenge &&
      !tryingExample &&
      !window.inkOffline &&
      mapWidth === 300 &&
      !window.location.pathname.includes("school");
    // 社区作品使用原版方形格式，大地图只在本机保存。
    const local =
      !challenge &&
      (window.inkOffline ||
        (this.props.location.pathname === "/" &&
          !this.props.location.hash &&
          !currentSubmission &&
          !this.state.restoringLocal));
    return (
      <React.Fragment>
        <header className={tryingExample ? "trying-example" : ""}>
          <div className="title">
            <h1>墨里流沙</h1>
            <span className="seal">沙盘</span>
          </div>

          <nav>
            {tryingExample && (
              <>
                <button id="example-return" onClick={returnOriginal}>
                  返回原画
                </button>
                <button id="example-keep" onClick={keepExample}>
                  用作新画
                </button>
              </>
            )}
            {local && (
              <button id="example" onClick={() => this.showPanel("examples")}>
                画例
              </button>
            )}
            {community && (
              <>
                <Link to="/browse/">画廊</Link>
                <button disabled={loading} onClick={() => this.upload()}>
                  {loading ? "载入中" : "发布"}
                </button>
              </>
            )}
            {!window.inkOffline && this.props.location.hash && (
              <Link id="return-local" to="/" title="返回本地地图">
                返回
              </Link>
            )}
            {local && !tryingExample && (
              <button
                id="challenges"
                onClick={() => this.showPanel("challenges")}
              >
                闯关
              </button>
            )}
            {challenge && (
              <button id="challenge-exit" onClick={exitChallenge}>
                退出
              </button>
            )}
            {challenge && won && next && (
              <button id="challenge-next" onClick={() => startChallenge(next)}>
                下一关
              </button>
            )}
            {local && (
              <button
                id="weather"
                aria-pressed={this.state.weatherOn}
                onClick={() => this.showPanel("weather")}
              >
                天气
              </button>
            )}
            {local && !tryingExample && (
              <button
                id="worlds"
                title="地图与存档"
                onClick={() => this.showPanel("worlds")}
              >
                地图
              </button>
            )}
            <button
              id="save"
              disabled={loading}
              onClick={() => this.showPanel("save")}
            >
              保存
            </button>
            <button id="help" onClick={() => this.showPanel("help")}>
              玩法
            </button>
          </nav>
        </header>
        <div className="bar" inert={loading ? "" : undefined}>
          <button
            id="pause"
            aria-pressed={paused}
            onClick={() => this.togglePause()}
          >
            {paused ? "继续" : "暂停"}
          </button>
          <button id="undo" onClick={undo}>
            撤销
          </button>
          {challenge ? (
            <button
              id="challenge-retry"
              onClick={() => startChallenge(challenge)}
            >
              重试
            </button>
          ) : (
            <button id="clear" onClick={() => this.reset()}>
              清空
            </button>
          )}
          <Viewport
            key={this.state.viewId}
            size={lifeTool ? null : size}
            onSize={(event, index) => this.setSize(event, index)}
          />
        </div>
        <aside inert={loading ? "" : undefined}>
          {challenge ? (
            <div className="heading challenge-heading">
              <h2>{challenge.name}</h2>
              <strong className="challenge-status" role="status">
                {won
                  ? next
                    ? "已通关"
                    : "已通关 · 退出返回创作"
                  : goalText || "准备中"}
              </strong>
            </div>
          ) : (
            <div className="heading">
              {local ? (
                <div className="tool-tabs">
                  {groups.map((tab) => (
                    <button
                      key={tab.id}
                      id={tab.id}
                      aria-pressed={group === tab}
                      onClick={() => {
                        if (tab === group) return;
                        const previous = tab.tools.find(
                          (t) => t.id === selectedElement
                        );
                        this.selectTool(
                          previous ||
                            (tab.tools === materials
                              ? { id: Species.Water }
                              : tab.tools[0])
                        );
                      }}
                    >
                      {tab.name}
                    </button>
                  ))}
                </div>
              ) : (
                <h2>元素</h2>
              )}
              <button
                id="scene"
                aria-haspopup="dialog"
                title={"当前画风为" + styles.find(([id]) => id === art)[1]}
                onClick={() => this.showPanel("style")}
              >
                画风
              </button>

              <button id="book" onClick={() => this.showPanel("book")}>
                <span>{category}</span>图鉴
              </button>
            </div>
          )}
          <div
            className={
              challenge
                ? "palette challenge-tools"
                : ("palette " + group.style).trim()
            }
          >
            {available.map((item) => (
              <button
                className="mat"
                id={
                  challenge
                    ? "tool-" + item.id
                    : prefix
                    ? prefix + item.id
                    : undefined
                }
                key={item.id}
                aria-pressed={item === current}
                style={{ "--paint": item.color }}
                onClick={() => this.selectTool(item)}
              >
                {item.name}
              </button>
            ))}
            {tools === paints && (
              <button
                className="mat"
                id="paint-example"
                onClick={() => showPond("ink")}
              >
                墨池画例
              </button>
            )}
          </div>
          {!challenge && lifeTool && (
            <div className="brush ecology-actions">
              <h2>轻点画布</h2>
              <button
                id={prefix + "example"}
                title="试画期间保留原画"
                onClick={() =>
                  showPond(tools === buildingTools ? "village" : "spring")
                }
              >
                {tools === buildingTools ? "水乡画例" : "春塘画例"}
              </button>
              <button
                id={prefix + "remove"}
                aria-pressed={current === remove}
                onClick={() => this.selectTool(remove)}
              >
                移除
              </button>
            </div>
          )}
          <div className="hint" role="status">
            {local && saveWarning ? (
              <button
                id="save-warning"
                onClick={tryingExample ? returnOriginal : () => this.showPanel("worlds")}
              >
                {tryingExample
                  ? "原画尚未保存，点此返回原画"
                  : saveWarning === "conflict"
                  ? "其他页面已更新，点此另存副本"
                  : "仅本页保留，关闭会丢失，点此重试"}
              </button>
            ) : (
              <div>
                <strong>{challenge ? "目标" : current.name}</strong>
                <p>
                  {(lifeTool && lifeNotice) ||
                    (challenge ? challenge.goal : current.tip)}
                </p>
              </div>
            )}
          </div>
        </aside>
        {panel && (
          <div className="menu-scrim">
            <div
              className="menu manual"
              role="dialog"
              aria-modal="true"
              onKeyDown={(event) => this.panelKeyDown(event)}
            >
              <button
                autoFocus
                className="x"
                aria-label="关闭"
                disabled={switching}
                onClick={() => this.hidePanel()}
              >
                ×
              </button>
              {panel === "style" ? (
                <>
                  <h2>画风</h2>
                  <div className="map-options season-options art-options">
                    {styles.map(([id, title], i) => (
                      <button
                        key={id}
                        id={"style-" + id}
                        className="mat"
                        aria-pressed={art === id}
                        onClick={() => {
                          // 画风只改变显示，沿用原来的暂停状态、视野和撤销历史。
                          this.setState({ art: id }, scheduleSave);
                          this.hidePanel();
                        }}
                      >
                        <span
                          className="art-view"
                          style={{ backgroundPosition: i * 50 + "% center" }}
                        />
                        {title}
                      </button>
                    ))}
                  </div>
                  <p>暂停后，可对比同一刻的笔墨。</p>
                </>
              ) : panel === "examples" ? (
                <>
                  <h2>四季画例</h2>
                  <p>试画不会覆盖原画。想继续创作并自动保存，点「用作新画」。</p>
                  <div className="map-options season-options">
                    {scenes.map(([id, title, backgroundPosition]) => (
                      <button
                        key={id}
                        id={"example-" + id}
                        className="mat"
                        onClick={() => this.openExample(id)}
                      >
                        <span
                          className="season-view"
                          style={{ backgroundPosition }}
                        />
                        {title}
                      </button>
                    ))}
                  </div>
                  <button
                    id="example-classic"
                    onClick={() => this.openExample("classic")}
                  >
                    原版画例 · 松石山水
                  </button>
                </>
              ) : panel === "challenges" ? (
                <>
                  <h2>闯关</h2>
                  <p>任选一关。自由画布会自动保留，退出或刷新后回到原作。</p>
                  {challenges.map((level, i) => (
                    <button
                      className="record challenge-entry"
                      id={"level-" + level.id}
                      key={level.id}
                      onClick={() => startChallenge(level)}
                    >
                      <strong>
                        {i + 1} · {level.name}
                      </strong>
                      <span>{level.goal}</span>
                    </button>
                  ))}
                </>
              ) : panel === "weather" ? (
                <WeatherPanel
                  weather={weather}
                  apply={(settings) => {
                    remember();
                    setWeather(settings);
                    this.hidePanel();
                    scheduleSave();
                  }}
                />
              ) : panel === "worlds" ? (
                <WorldPanel
                  width={mapWidth}
                  warning={saveWarning}
                  busy={switching}
                  onBusy={(switching) => this.setState({ switching })}
                />
              ) : panel === "save" ? (
                <>
                  <h2>保存画作</h2>
                  <p>长按图片保存到相册，或下载到本机。</p>
                  <img src={this.state.preview} alt="当前画作" />
                  <a download="墨里流沙.png" href={this.state.preview}>
                    下载图片
                  </a>
                  {local && !tryingExample && (
                    <button
                      className="save-local"
                      onClick={() =>
                        this.setState({ panel: "worlds", preview: null })
                      }
                    >
                      本地存档
                    </button>
                  )}
                </>
              ) : (
                <Info
                  book={panel === "book"}
                  category={category}
                  tools={tools}
                  select={(item) => {
                    this.selectTool(item);
                    this.hidePanel();
                  }}
                />
              )}
            </div>
          </div>
        )}
        {this.state.currentSubmission && (
          <div className="submission-title">
            <button
              onClick={() => this.incScore()}
              title={this.state.currentSubmission.liked ? "已点赞" : "点赞"}
            >
              {this.state.currentSubmission.liked ? "🖤" : "+♡"}
              {this.state.currentSubmission.data.score}{" "}
            </button>
            {this.state.currentSubmission.data.title}
          </div>
        )}

        {this.state.submissionMenuOpen && (
          <Menu close={() => this.closeMenu()}>
            <h4>发布作品，可在标题中添加 #标签</h4>
            <p>
              画廊仅保留元素。要保留天气、生物和建筑，请另存到本地地图或导出图片。
            </p>
            <p>请友善交流。发布仇恨或色情内容将被封禁。</p>
            <img
              src={this.state.data.dataURL}
              className="submissionImg"
              alt="作品预览"
            />
            <SignInButton>
              <div style={{ display: "flex" }}>
                <input
                  maxLength="200"
                  placeholder="作品标题"
                  value={this.state.title}
                  onChange={(e) => this.setState({ title: e.target.value })}
                />
                <button
                  disabled={this.state.submitting || this.rateLimited()}
                  onClick={() => this.submit()}
                >
                  发布
                </button>
              </div>
            </SignInButton>
          </Menu>
        )}
      </React.Fragment>
    );
  }
  // 预览沿用当前帧，避免切换画风或保存时重新模拟。
  showPanel(panel) {
    this.panelTrigger = document.activeElement;
    const wasPaused = this.state.paused;
    finishStroke();
    if ((panel === "worlds" || panel === "save") && !this.state.saveWarning)
      saveProgress();
    this.pause();
    let preview = null;
    if (panel === "save") {
      drawSand();
      const image = document.createElement("canvas");
      const sand = document.getElementById("sand-canvas");
      image.width = sand.width;
      image.height = sand.height;
      const context = image.getContext("2d");
      context.fillStyle = "#fcfaf0";
      context.fillRect(0, 0, image.width, image.height);
      context.drawImage(
        document.getElementById("fluid-canvas"),
        0,
        0,
        image.width,
        image.height
      );
      // 与屏幕图层顺序一致，缩放后也导出整幅天空。
      context.drawImage(document.getElementById("atmosphere"), 0, 0);
      context.drawImage(sand, 0, 0);
      context.drawImage(document.getElementById("building-canvas"), 0, 0);
      context.drawImage(document.getElementById("plant-canvas"), 0, 0);
      context.drawImage(document.getElementById("life-canvas"), 0, 0);
      preview = image.toDataURL();
    }
    this.setState({ panel, wasPaused, preview });
  }

  hidePanel() {
    if (!this.state.wasPaused) this.play();
    this.setState({ panel: null, preview: null }, () =>
      this.panelTrigger?.focus()
    );
  }

  panelKeyDown(event) {
    if (event.key === "Escape" && !this.state.switching) this.hidePanel();
    if (event.key !== "Tab") return;
    // Tab 只在弹窗内循环，避免按回车时意外启动被遮住的沙盘。
    const items = event.currentTarget.querySelectorAll(
      "button:enabled, input:enabled, a[href]"
    );
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  // 生态和建筑工具不占用材料编号，切回元素时沿用原来的材料和笔触。
  selectTool(item) {
    const selection =
      typeof item.id === "string"
        ? { lifeTool: item.id }
        : { lifeTool: null, selectedElement: item.id };
    this.setState({ ...selection, lifeNotice: "" }, scheduleSave);
  }

  openExample(scene) {
    this.hidePanel();
    showPond(scene);
  }

  // 读取与写入共用五分钟窗口，损坏的计数不能阻止玩家打开发布窗口。
  recentPosts() {
    let posts = this.sessionPosts;
    if (!posts) {
      try {
        posts = JSON.parse(localStorage.getItem("postList") || "[]");
      } catch {
        return [];
      }
    }
    if (!Array.isArray(posts)) return [];
    const now = Date.now();
    return posts.filter(
      (time) => Number.isFinite(time) && time > now - 300000 && time <= now
    );
  }
}

export { sizeMap, Index };
