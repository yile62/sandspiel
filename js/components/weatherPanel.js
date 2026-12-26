import React, { useState } from "react";
import { events, modes, seasons } from "../weather";

const times = ["晨光", "正午", "黄昏", "夜晚"];
const hints = {
  off: "保持原有沙盘，停止降水、昼夜变化和自然事件。",
  cycle: "日照让水面蒸发，云积满后降水。先画一片湖，再观察水位变化。",
  sun: "日照加快蒸发。春夏秋的白天，露在外面的冰会逐渐融化。",
  rain: "雨滴沿山石流下，汇入低处。试着用石墙搭一座屋檐。",
  storm: "风雨交加，闪电会引燃露天的树木和草叶。",
  snow: "积雪凝成寒冰，接触水面后会逐渐封冻。",
  wind: "阵风从左往右吹，试着撒一把彩尘观察风向。",
  flood: "两岸涌入洪水，持续约 5 秒。可用「撤销」回到触发前。",
  drought: "露天积水快速蒸发，持续约 5 秒。屋檐下的水会保留。",
  volcano: "右岸喷出岩浆，持续约 5 秒。试试用水冷却熔岩。",
};

export default function WeatherPanel({ weather, apply }) {
  const [mode, setMode] = useState(weather.mode);
  const [season, setSeason] = useState(weather.season);
  const [time, setTime] = useState(weather.time);
  const [auto, setAuto] = useState(weather.auto);
  const [event, setEvent] = useState(weather.event);
  const continuing = event && event === weather.event;
  const action = mode === "off" ? "关闭天气" : "应用天气";
  const period = (Math.round(time * 4) + 3) % 4;

  // 先调整选项，点应用才修改沙盘。关闭面板时可放弃这次选择。
  function chooseMode(next) {
    setMode(next);
    if (next === "off") {
      setEvent("");
      setAuto(false);
    } else if (next === "cycle") {
      setAuto(true);
    }
  }

  function confirm() {
    apply({
      ...weather,
      mode,
      season,
      time,
      auto,
      event,
      // 调整时辰或季节时，延续当前自然事件的剩余时间。
      eventTick: continuing ? weather.eventTick : 0,
      tick: mode === weather.mode ? weather.tick : 0,
      bolt: mode === "storm" ? weather.bolt : null,
    });
  }

  return (
    <section id="weather-panel">
      <h2>天气与自然</h2>
      <div className="conditions">
        {Object.entries(modes).map(([id, name]) => (
          <button
            key={id}
            id={"weather-" + id}
            aria-pressed={mode === id}
            onClick={() => chooseMode(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="weather-row">
        <strong>季节</strong>
        {seasons.map((name, i) => (
          <button
            key={name}
            id={"season-" + i}
            aria-pressed={season === i}
            onClick={() => {
              if (mode === "off") chooseMode("sun");
              setSeason(i);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="weather-row">
        <strong>时辰</strong>
        {times.map((name, i) => (
          <button
            key={name}
            id={"time-" + i}
            aria-pressed={period === i}
            onClick={() => {
              if (mode === "off") chooseMode("sun");
              setTime(((i + 1) % 4) / 4);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <label>
        <input
          type="checkbox"
          id="weather-auto"
          checked={auto}
          onChange={(e) => {
            if (mode === "off") chooseMode("cycle");
            setAuto(e.target.checked);
          }}
        />
        昼夜与四季自动轮转
        <small>每分钟过一季</small>
      </label>
      <h2>自然事件</h2>
      <div className="events">
        {Object.entries(events).map(([id, name]) => (
          <button
            key={id}
            id={"event-" + id}
            aria-pressed={event === id}
            onClick={() => {
              if (mode === "off") chooseMode("sun");
              setEvent(event === id ? "" : id);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <p role="status">{hints[event || mode]}</p>
      <button id="weather-apply" onClick={confirm}>
        {event && !continuing ? "触发" + events[event] : action}
      </button>
    </section>
  );
}
