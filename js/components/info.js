import React from "react";
import { materials, MaterialIcon } from "./materials";

const Info = ({ book = false, select }) => (
  <div className="Info">
    {book ? (
      <>
        <h2>元素图鉴</h2>
        {materials.map((item) => (
          <button className="record" key={item.id} onClick={() => select(item)}>
            <MaterialIcon item={item} />
            <strong>{item.name}</strong>
            <span>{item.tip}</span>
          </button>
        ))}
      </>
    ) : (
      <>
        <h2>墨里流沙</h2>
        <p>
          选一种元素和笔触大小，在画布上按住或拖动。暂停后也能画，点「继续」就能看到变化。
        </p>
        <h3>缩放画布</h3>
        <p>
          点「放大」看细节，点百分比恢复全景。放大后点「移动」拖动画布，再点「绘制」继续落笔。保存时会保留整幅画。
        </p>
        <h3>试试这三笔</h3>
        <p>
          画一段弯曲的石墙，兜住清水。在水里撒一把细沙，看它慢慢沉底。最后点一点岩浆，看水遇热后留下什么。
        </p>
        <p>
          想种花，可以在干燥的沙丘上撒几粒种子。用风划过花丛，或者换橡皮擦去一部分。
        </p>
        <h3>保存与对比</h3>
        <p>
          点「对比像素」可在同一幅作品上切换画风。保存会导出当前画面的 PNG
          图片。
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
