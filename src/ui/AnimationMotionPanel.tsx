import { useMemo, useState } from "react";
import { motionTargetAt, type MotionTarget } from "./animationMonsterRules";
import { rootMotionAt, type RootMotionAnalysis } from "./animationRootMotion";

type Props = {
  target?: MotionTarget | null;
  analysis: RootMotionAnalysis | null;
  duration: number;
  time: number;
  enabled: boolean;
  language: "zh" | "en";
  onToggle: () => void;
  onSeek: (time: number) => void;
};

function Eye({ visible }: { visible: boolean }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{!visible && <path d="m3 3 18 18" />}</svg>;
}

export function AnimationMotionPanel({ analysis, target, duration, time, enabled, language, onToggle, onSeek }: Props) {
  const t = (zh: string, en: string) => language === "en" ? en : zh;
  const [visible, setVisible] = useState({ speed: true, displacement: true, targetSpeed: true, targetDisplacement: true });
  const paths = useMemo(() => {
    if (!analysis) return null;
    const maxSpeed = Math.max(analysis.maxSpeed, target?.speed ?? 0);
    const maxDisplacement = Math.max(analysis.maxDisplacement, target ? motionTargetAt(target, duration).displacement : 0);
    const point = (time: number, value: number, maximum: number) =>
      `${36 + time / (duration || 1) * 228},${108 - value / (maximum || 1) * 82}`;
    const samples = analysis.samples.filter((_, i) => i % Math.max(1, Math.ceil(analysis.samples.length / 300)) === 0 || i === analysis.samples.length - 1);
    const targetTimes = samples.map(sample => sample.time);
    if (target && target.ramp > 0 && target.ramp < duration) targetTimes.push(target.ramp);
    targetTimes.sort((a,b) => a - b);
    return {
      maxSpeed, maxDisplacement,
      speed: samples.map(s => point(s.time, s.speed, maxSpeed)).join(" "),
      displacement: samples.map(s => point(s.time, s.displacement, maxDisplacement)).join(" "),
      targetSpeed: target ? targetTimes.map(t => point(t, motionTargetAt(target, t).speed, maxSpeed)).join(" ") : "",
      targetDisplacement: target ? targetTimes.map(t => point(t, motionTargetAt(target, t).displacement, maxDisplacement)).join(" ") : ""
    };
  }, [analysis, duration, target]);
  const current = analysis ? rootMotionAt(analysis, time) : null;
  const goal = target ? motionTargetAt(target, time) : null;
  const curves = [
    { key: "speed", label: t("当前速度", "Current speed"), value: current?.speed, unit: "m/s", color: "root-speed" },
    { key: "displacement", label: t("当前位移", "Current displacement"), value: current?.displacement, unit: "m", color: "root-displacement" },
    { key: "targetSpeed", label: t("目标速度", "Target speed"), value: goal?.speed, unit: "m/s", color: "root-target-speed" },
    { key: "targetDisplacement", label: t("目标位移", "Target displacement"), value: goal?.displacement, unit: "m", color: "root-target-displacement" }
  ] as const;
  return <section className="animation-motion-panel" aria-label={t("动画信息与 root 曲线", "Animation information and root curves")}>
    <div className="animation-motion-heading"><label className="animation-root-toggle"><input type="checkbox" role="switch" checked={enabled} disabled={!analysis} onChange={onToggle} />{t("Root 位移", "Root motion")}</label></div>
    <div className="animation-motion-summary"><span>{t("时长", "Duration")} {duration.toFixed(2)} s</span>{analysis && <><span>Root: {analysis.boneName}</span><span>{t("累计路程", "Travel")} {analysis.distance.toFixed(2)} m</span></>}</div>
    {analysis && paths ? <>
      <div className="animation-root-chart"><svg viewBox="0 0 300 134" role="img" aria-label={t("Root 位移与速度随时间变化；左轴米，右轴米每秒", "Root displacement and speed over time; left axis metres, right axis metres per second")}>
        {[26, 67, 108].map(y => <line key={y} x1="36" x2="264" y1={y} y2={y} className="animation-chart-grid" />)}
        <text x="3" y="13" className="root-displacement-color">m</text><text x="272" y="13" className="root-speed-color">m/s</text>
        <text x="3" y="30" className="root-displacement-color">{paths.maxDisplacement.toFixed(1)}</text><text x="270" y="30" className="root-speed-color">{paths.maxSpeed.toFixed(1)}</text>
        <text x="16" y="111">0</text><text x="276" y="111">0</text>
        {curves.map(({key, color}) => visible[key] && paths[key] && <polyline key={key} points={paths[key]} className={`${color}-curve`} />)}
        <line x1={36 + time / (duration || 1) * 228} x2={36 + time / (duration || 1) * 228} y1="24" y2="108" className="animation-chart-playhead" />
        <text x="36" y="127">0 s</text><text x="264" y="127" textAnchor="end">{duration.toFixed(2)} s</text>
      </svg></div>
      <div className="animation-curve-visibility">
        {curves.map(({key, label, value, unit, color}) => <button type="button" key={key} className={`${color}-color`}
          aria-pressed={visible[key]} disabled={value == null} onClick={() => setVisible(previous => ({ ...previous, [key]: !previous[key] }))}>
          <Eye visible={visible[key] && value != null} />{label} {value == null ? "—" : `${value.toFixed(2)} ${unit}`}
        </button>)}
      </div>
    </> : <p className="animation-motion-unavailable">{t("未找到可绑定的 Root 平移或旋转轨道", "No bindable root translation or rotation track found")}</p>}
    <input className="animation-motion-seek" type="range" min="0" max={duration || 0} step="0.001" value={Math.min(time, duration)} disabled={!duration} aria-label={t("动画时间", "Animation time")} onChange={event => onSeek(Number(event.target.value))} />
    <div className="animation-motion-time">{time.toFixed(2)} / {duration.toFixed(2)} s</div>
  </section>;
}
