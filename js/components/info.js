import React from "react";
import { materials, MaterialIcon } from "./materials";

const Info = ({
  book = false,
  category = "元素",
  tools = materials,
  select,
}) => (
  <div className="Info">
    {book ? (
      <>
        <h2>{category}图鉴</h2>
        {tools.map((item) => (
          <button
            className={tools === materials ? "record" : "record organism"}
            key={item.id}
            onClick={() => select(item)}
          >
            {tools === materials && <MaterialIcon item={item} />}
            <strong>{item.name}</strong>
            <span>{item.tip}</span>
          </button>
        ))}
      </>
    ) : (
      <>
        <h2>墨里流沙</h2>
        <p>
          选一种元素，点「笔触」选择粗细，在画布上按住或拖动。暂停后也能画，点「继续」就能看到变化。
        </p>
        <h3>缩放画布</h3>
        <p>
          单指绘制，双指捏合缩放、拖动平移。点「视野」可放大、缩小或切换到「移动」。要继续落笔，再点「视野」里的「绘制」。点「全景」恢复原尺寸。
        </p>
        <h3>四季画例</h3>
        <p>
          点「画例」选一季，试着在夏夜的荷塘里放鱼，或把冬日松亭的天气改成夏季晴天，看池水解冻。画例可以继续编辑，也可以撤销回到原画。
        </p>
        <h3>地图与存档</h3>
        <p>
          在「地图」里切换小地图和面积为它三倍的大地图。两张地图分别自动保存，下次用同一浏览器打开同一文件即可继续。想保留某一刻的画面和材料，可以存入三个手动存档位之一。
        </p>
        <h3>天气与自然</h3>
        <p>
          选「天气」里的「自然循环」，再点「应用天气」。白天，露天的水蒸发成云，随后落雨。冬天水面结冰，换到夏季正午可以看到冰层融化。
        </p>
        <p>
          洪水、干旱和火山喷发需要手动触发。暂停时天气也会停下，点「继续」观察变化。用「撤销」恢复上一步的材料和天气。
        </p>
        <h3>扩展材料</h3>
        <p>
          在「扩展」里试试泥土遇水变成黏土，再用火烧成青砖。用青砖围一个池子，放入泉眼观察水位。选排水口可以把水排走。
        </p>
        <h3>调色入水</h3>
        <p>
          点「墨彩」里的「墨池画例」，试着往水里添花青和藤黄。空中落笔会滴下彩水。用「洗色」擦去颜色，水仍留在原处。
        </p>
        <h3>生命与生态</h3>
        <p>
          本地地图中点「生态」，选一种生物，轻点画布即可放下。点「春塘画例」可换成一池春水，点「撤销」恢复原作。点「移除」后轻点树根或动物，保留原有地形。
        </p>
        <p>
          在沙岸种桃，缺水时用细雨浇灌。天气关闭时按春日生长。切换到夏季看荷花，夜里找萤火虫。鱼所在的水域干涸或结冰时会暂时隐去，清水回来后再出现。
        </p>
        <h3>建筑与提水</h3>
        <p>
          点「建筑」→「水乡画例」。在地上建亭台和楼阁，在河面架桥。把水车放在水面，右上方留出接水空间。水位下降或封冻时，水车会停转。
        </p>
        <h3>闯关</h3>
        <p>
          任选引水、灭火或造林，每关使用独立画布。目标持续达成一秒后通关。可以重试或导出图片，点「退出」回到自由创作。刷新会结束当前关卡。
        </p>
        <h3>试试这三笔</h3>
        <p>
          画一段弯曲的石墙，兜住清水。在水里撒一把细沙，看它慢慢沉底。最后点一点岩浆，看水遇热后留下什么。
        </p>
        <p>
          想种花，可以在干燥的沙丘上撒几粒种子。选「风」划过花丛，或换橡皮擦去一部分。
        </p>
        <h3>保存与对比</h3>
        <p>
          点「画风」切换淡彩水墨、重彩水墨和原始像素。暂停后切换，能对比同一刻的沙粒、水纹和山石。「保存」会按当前画风导出整幅 PNG
          图片，即使正在放大，也会保留画框之外的内容。
        </p>
        <hr />
        <p>
          基于 Max Bittker 的{" "}
          <a
            href="https://github.com/MaxBittker/sandspiel"
            target="_blank"
            rel="noreferrer"
          >
            Sandspiel
          </a>{" "}
          改编，沿用 MIT 许可。流体模拟源自 Pavel Dobryakov 的工作。
        </p>
        <p>
          原作灵感来自{" "}
          <a href="https://dan-ball.jp/en/javagame/dust/">Powder Game</a>。了解
          <a href="https://maxbittker.com/making-sandspiel">原作开发过程</a>或
          <a href="https://github.com/MaxBittker/sandspiel/issues">
            反馈原版问题
          </a>
          。
        </p>
        <p>请尊重其他创作者，拒绝欺凌和歧视。</p>
      </>
    )}
  </div>
);

export default Info;
