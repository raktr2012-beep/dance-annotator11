"use client";
import { useState, useRef, useEffect, useCallback } from "react";

const C = {
  bg: "#1a1a2e", surface: "#16213e", card: "#0f3460", accent: "#e94560",
  text: "#eaeaea", muted: "#a0a0b8", yellow: "#ffd32a", green: "#0be881",
  blue: "#4bcffa", pink: "#ff6b81", purple: "#d2b4fc", white: "#fff",
};

const PERSON_PRESETS = [
  { id: "teacher", label: "先生", color: "#ffd32a", emoji: "👩‍🏫" },
  { id: "child", label: "むすめ", color: "#ff6b81", emoji: "👧" },
  { id: "friend1", label: "おともだち1", color: "#0be881", emoji: "👦" },
  { id: "friend2", label: "おともだち2", color: "#4bcffa", emoji: "👧" },
  { id: "friend3", label: "おともだち3", color: "#d2b4fc", emoji: "👦" },
];

const ARROWS = [
  { dir: "", label: "なし" }, { dir: "up", label: "↑" }, { dir: "down", label: "↓" },
  { dir: "left", label: "←" }, { dir: "right", label: "→" },
  { dir: "upleft", label: "↖" }, { dir: "upright", label: "↗" },
  { dir: "downleft", label: "↙" }, { dir: "downright", label: "↘" },
];

function fmt(s) {
  if (!s && s !== 0) return "0:00";
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
}

// ── localStorage helpers ──
function loadSaved() {
  try {
    const d = localStorage.getItem("dance-annotations");
    return d ? JSON.parse(d) : [];
  } catch { return []; }
}
function saveToDisk(annotations) {
  try { localStorage.setItem("dance-annotations", JSON.stringify(annotations)); } catch {}
}

// ── Arrow SVG ──
function Arrow({ direction, color = "#fff", size = 34 }) {
  const p = {
    up: "M16 28V6M16 6L7 15M16 6L25 15",
    down: "M16 4V26M16 26L7 17M16 26L25 17",
    left: "M28 16H6M6 16L15 7M6 16L15 25",
    right: "M4 16H26M26 16L17 7M26 16L17 25",
    upleft: "M26 26L6 6M6 6V18M6 6H18",
    upright: "M6 26L26 6M26 6V18M26 6H14",
    downleft: "M26 6L6 26M6 26V14M6 26H18",
    downright: "M6 6L26 26M26 26V14M26 26H14",
  };
  if (!direction || !p[direction]) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path d={p[direction]} stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Btn({ children, onClick, bg, color, small, style = {}, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: small ? "6px 12px" : "10px 16px", borderRadius: 8, border: "none",
      fontSize: small ? 12 : 14, fontWeight: 600, cursor: disabled ? "default" : "pointer",
      background: bg || C.card, color: color || C.white, opacity: disabled ? 0.4 : 1,
      whiteSpace: "nowrap", ...style,
    }}>{children}</button>
  );
}

function PersonBadge({ person, small }) {
  const p = PERSON_PRESETS.find((pr) => pr.id === person) || PERSON_PRESETS[0];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 3, background: p.color + "22",
      border: `1px solid ${p.color}`, borderRadius: 12, padding: small ? "1px 6px" : "2px 8px",
      fontSize: small ? 10 : 12, color: p.color, fontWeight: 600,
    }}>{p.emoji} {p.label}</span>
  );
}

// ── Video Panel ──
function VideoPanel({ videoSrc, setVideoSrc, annotations, currentTime, setCurrentTime,
  duration, setDuration, isPlaying, setIsPlaying, onClickVideo, speed, compact, label }) {
  const vRef = useRef(null);
  const cRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (vRef.current) vRef.current.playbackRate = speed;
  }, [speed]);

  const toggle = () => {
    if (!vRef.current) return;
    if (isPlaying) vRef.current.pause(); else vRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const seek = (t) => {
    if (vRef.current) vRef.current.currentTime = t;
    setCurrentTime(t);
  };

  const stepFrame = (d) => {
    if (!vRef.current) return;
    vRef.current.pause(); setIsPlaying(false);
    vRef.current.currentTime = Math.max(0, vRef.current.currentTime + d / 30);
  };

  const visible = (annotations || []).filter(
    (a) => currentTime >= a.time && currentTime <= a.time + a.duration
  );

  useEffect(() => {
    if (vRef.current && Math.abs(vRef.current.currentTime - currentTime) > 0.15 && !isPlaying) {
      vRef.current.currentTime = currentTime;
    }
  }, [currentTime]);

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (f) setVideoSrc(URL.createObjectURL(f));
  };

  if (!videoSrc) {
    return (
      <div style={{
        border: `2px dashed ${C.card}`, borderRadius: 14, padding: compact ? 16 : 24,
        background: C.surface, textAlign: "center",
      }}>
        <div style={{ fontSize: compact ? 28 : 40, marginBottom: 8 }}>🎬</div>
        <div style={{ fontSize: compact ? 12 : 15, fontWeight: 600, marginBottom: 12 }}>
          {label || "ダンス動画をえらぶ"}
        </div>
        <input ref={fileRef} type="file" accept="video/*" onChange={handleFile} style={{ display: "none" }} />
        <Btn onClick={() => fileRef.current?.click()} bg={C.accent}
          style={{ width: "100%", padding: "12px 0", fontSize: 15 }}>
          📁 動画をえらぶ
        </Btn>
        <div style={{ fontSize: 10, color: C.muted, marginTop: 8 }}>
          カメラロール・ファイルから選べます
        </div>
      </div>
    );
  }

  return (
    <div>
      <div ref={cRef}
        onClick={(e) => {
          if (onClickVideo) {
            const r = cRef.current.getBoundingClientRect();
            onClickVideo(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
          }
        }}
        style={{
          position: "relative", borderRadius: 10, overflow: "hidden",
          background: "#000", cursor: onClickVideo ? "crosshair" : "default",
        }}>
        <video ref={vRef} src={videoSrc} playsInline
          onTimeUpdate={() => { if (vRef.current) setCurrentTime(vRef.current.currentTime); }}
          onLoadedMetadata={() => { if (vRef.current) setDuration(vRef.current.duration); }}
          onEnded={() => setIsPlaying(false)}
          style={{ width: "100%", display: "block" }} />

        {/* Highlight frames */}
        {visible.filter(a => a.type === "highlight").map(a => (
          <div key={a.id} style={{
            position: "absolute", left: `${a.position.x - a.size / 2}%`, top: `${a.position.y - a.size / 1.2}%`,
            width: `${a.size}%`, height: `${a.size * 1.6}%`,
            border: `3px solid ${a.color}`, borderRadius: a.shape === "circle" ? "50%" : 8,
            pointerEvents: "none", zIndex: 8,
            boxShadow: `0 0 12px ${a.color}55, inset 0 0 12px ${a.color}15`,
          }}>
            <span style={{
              position: "absolute", top: -22, left: "50%", transform: "translateX(-50%)",
              fontSize: 11, fontWeight: 700, color: a.color, background: "rgba(0,0,0,0.75)",
              padding: "2px 8px", borderRadius: 8, whiteSpace: "nowrap",
            }}>{a.personLabel}</span>
          </div>
        ))}

        {/* Text annotations */}
        {visible.filter(a => a.type === "text").map(a => (
          <div key={a.id} style={{
            position: "absolute", left: `${a.position.x}%`, top: `${a.position.y}%`,
            transform: "translate(-50%, -50%)", pointerEvents: "none",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 2, zIndex: 10,
          }}>
            {a.arrow && <Arrow direction={a.arrow} color={a.color} size={compact ? 28 : 34} />}
            <div style={{
              background: "rgba(0,0,0,0.8)", border: `2px solid ${a.color}`, borderRadius: 8,
              padding: "5px 10px", fontSize: compact ? 12 : 15, fontWeight: 700,
              color: a.color, maxWidth: 220, textAlign: "center",
              textShadow: "0 1px 3px rgba(0,0,0,0.8)",
            }}>{a.text}</div>
          </div>
        ))}

        {speed !== 1 && (
          <div style={{
            position: "absolute", top: 6, right: 6, background: C.accent,
            borderRadius: 16, padding: "2px 10px", fontSize: 12, fontWeight: 700, color: C.white,
          }}>{speed}x</div>
        )}
      </div>

      {/* Timeline */}
      <div style={{ margin: "6px 0", position: "relative" }}>
        <input type="range" min={0} max={duration || 1} step={0.01} value={currentTime}
          onChange={(e) => seek(parseFloat(e.target.value))}
          style={{ width: "100%", accentColor: C.accent }} />
        {(annotations || []).map(a => (
          <div key={a.id} onClick={() => seek(a.time)} style={{
            position: "absolute", left: `${(a.time / (duration || 1)) * 100}%`, top: 0,
            width: 6, height: 6, borderRadius: "50%", background: a.color,
            cursor: "pointer", transform: "translateX(-50%)", zIndex: 2,
          }} />
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.muted }}>
          <span>{fmt(currentTime)}</span><span>{fmt(duration)}</span>
        </div>
      </div>

      {/* Playback controls */}
      <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap" }}>
        <Btn onClick={() => stepFrame(-1)} small>◀◀</Btn>
        <Btn onClick={toggle} bg={C.accent}>{isPlaying ? "⏸ とめる" : "▶ 再生"}</Btn>
        <Btn onClick={() => stepFrame(1)} small>▶▶</Btn>
      </div>

      <div style={{ textAlign: "center", marginTop: 6 }}>
        <input ref={fileRef} type="file" accept="video/*" onChange={handleFile} style={{ display: "none" }} />
        <button onClick={() => fileRef.current?.click()}
          style={{ background: "none", border: "none", color: C.muted, fontSize: 11,
            textDecoration: "underline", cursor: "pointer" }}>
          べつの動画にする
        </button>
      </div>
    </div>
  );
}

// ── Main App ──
export default function DanceAnnotator() {
  const [mode, setMode] = useState("single");
  const [speed, setSpeed] = useState(1);

  // Single
  const [videoSrc, setVideoSrc] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Compare
  const [videoSrcA, setVideoSrcA] = useState(null);
  const [videoSrcB, setVideoSrcB] = useState(null);
  const [timeA, setTimeA] = useState(0);
  const [timeB, setTimeB] = useState(0);
  const [durA, setDurA] = useState(0);
  const [durB, setDurB] = useState(0);
  const [playA, setPlayA] = useState(false);
  const [playB, setPlayB] = useState(false);

  // Annotations
  const [annotations, setAnnotations] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState("text");
  const [formSide, setFormSide] = useState("main");
  const [editId, setEditId] = useState(null);

  // Text form
  const [fText, setFText] = useState("");
  const [fPerson, setFPerson] = useState("teacher");
  const [fArrow, setFArrow] = useState("");
  const [fPos, setFPos] = useState({ x: 50, y: 30 });
  const [fDur, setFDur] = useState(3);

  // Highlight form
  const [hPos, setHPos] = useState({ x: 50, y: 50 });
  const [hSize, setHSize] = useState(18);
  const [hShape, setHShape] = useState("circle");
  const [hPerson, setHPerson] = useState("teacher");
  const [hDur, setHDur] = useState(3);

  // Load saved annotations on mount
  useEffect(() => {
    const saved = loadSaved();
    if (saved.length) setAnnotations(saved);
  }, []);

  // Save annotations whenever they change
  useEffect(() => {
    saveToDisk(annotations);
  }, [annotations]);

  const getColor = (pid) => (PERSON_PRESETS.find(p => p.id === pid) || PERSON_PRESETS[0]).color;
  const getLabel = (pid) => {
    const p = PERSON_PRESETS.find(pr => pr.id === pid);
    return p ? `${p.emoji} ${p.label}` : pid;
  };

  const ct = mode === "single" ? currentTime : (formSide === "b" ? timeB : timeA);
  const speeds = [0.25, 0.5, 0.75, 1];
  const cycleSpeed = () => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length]);

  const openTextForm = (side = "main") => {
    if (mode === "single") setIsPlaying(false);
    else { setPlayA(false); setPlayB(false); }
    setFormType("text"); setFormSide(side); setEditId(null);
    setFText(""); setFPerson("teacher"); setFArrow(""); setFPos({ x: 50, y: 30 }); setFDur(3);
    setShowForm(true);
  };

  const openHighlightForm = (side = "main") => {
    if (mode === "single") setIsPlaying(false);
    else { setPlayA(false); setPlayB(false); }
    setFormType("highlight"); setFormSide(side); setEditId(null);
    setHPos({ x: 50, y: 50 }); setHSize(18); setHShape("circle"); setHPerson("teacher"); setHDur(3);
    setShowForm(true);
  };

  const handleVideoClick = (x, y) => {
    if (!showForm) return;
    if (formType === "text") setFPos({ x: Math.round(x), y: Math.round(y) });
    else setHPos({ x: Math.round(x), y: Math.round(y) });
  };

  const saveAnnotation = () => {
    const time = ct;
    if (formType === "text") {
      if (!fText.trim()) return;
      const ann = {
        id: editId || Date.now(), type: "text", time, text: fText,
        person: fPerson, color: getColor(fPerson), arrow: fArrow,
        position: fPos, duration: fDur, side: formSide,
      };
      if (editId) setAnnotations(prev => prev.map(a => a.id === editId ? ann : a));
      else setAnnotations(prev => [...prev, ann].sort((a, b) => a.time - b.time));
    } else {
      const ann = {
        id: editId || Date.now(), type: "highlight", time,
        person: hPerson, personLabel: getLabel(hPerson),
        color: getColor(hPerson), position: hPos,
        size: hSize, shape: hShape, duration: hDur, side: formSide,
      };
      if (editId) setAnnotations(prev => prev.map(a => a.id === editId ? ann : a));
      else setAnnotations(prev => [...prev, ann].sort((a, b) => a.time - b.time));
    }
    setShowForm(false);
  };

  const editAnnotation = (ann) => {
    setFormSide(ann.side || "main"); setEditId(ann.id);
    if (ann.type === "highlight") {
      setFormType("highlight"); setHPos(ann.position); setHSize(ann.size);
      setHShape(ann.shape); setHPerson(ann.person); setHDur(ann.duration);
    } else {
      setFormType("text"); setFText(ann.text); setFPerson(ann.person);
      setFArrow(ann.arrow || ""); setFPos(ann.position); setFDur(ann.duration);
    }
    setShowForm(true);
  };

  const deleteAnn = (id) => {
    setAnnotations(prev => prev.filter(a => a.id !== id));
    if (editId === id) setShowForm(false);
  };

  const clearAll = () => {
    if (confirm("すべての解説を削除しますか？")) {
      setAnnotations([]);
    }
  };

  const mainAnns = annotations.filter(a => !a.side || a.side === "main");
  const aAnns = annotations.filter(a => a.side === "a");
  const bAnns = annotations.filter(a => a.side === "b");
  const sorted = [...annotations].sort((a, b) => a.time - b.time);

  return (
    <div style={{ background: C.bg, minHeight: "100dvh", color: C.text, paddingBottom: 40 }}>
      {/* Header */}
      <div style={{
        padding: "14px 16px", background: C.surface,
        borderBottom: `2px solid ${C.accent}`, position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              <span style={{ color: C.accent }}>♪</span> ダンス解説メーカー
            </h1>
            <p style={{ margin: 0, fontSize: 10, color: C.muted }}>動画にわかりやすい解説をつけよう</p>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            <Btn onClick={() => setMode("single")} bg={mode === "single" ? C.accent : C.card} small>
              1画面
            </Btn>
            <Btn onClick={() => setMode("compare")} bg={mode === "compare" ? C.accent : C.card} small>
              くらべる
            </Btn>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
          {PERSON_PRESETS.map(p => (
            <span key={p.id} style={{
              display: "inline-flex", alignItems: "center", gap: 3,
              fontSize: 10, color: p.color, background: p.color + "15",
              border: `1px solid ${p.color}33`, borderRadius: 10, padding: "2px 8px",
            }}>{p.emoji} {p.label}</span>
          ))}
        </div>
      </div>

      <div style={{ padding: "12px 14px", maxWidth: 700, margin: "0 auto" }}>

        {/* ── SINGLE MODE ── */}
        {mode === "single" && (
          <>
            <VideoPanel
              videoSrc={videoSrc} setVideoSrc={setVideoSrc}
              annotations={mainAnns} currentTime={currentTime}
              setCurrentTime={setCurrentTime} duration={duration}
              setDuration={setDuration} isPlaying={isPlaying}
              setIsPlaying={setIsPlaying} speed={speed}
              onClickVideo={showForm ? handleVideoClick : null}
              label="ダンス動画をえらぶ"
            />
            {videoSrc && (
              <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 8, flexWrap: "wrap" }}>
                <Btn onClick={cycleSpeed} small>速さ {speed}x</Btn>
                <Btn onClick={() => openTextForm("main")} bg={C.green} color={C.bg} small>📝 解説を追加</Btn>
                <Btn onClick={() => openHighlightForm("main")} bg={C.blue} color={C.bg} small>⭕ 人物を囲む</Btn>
              </div>
            )}
          </>
        )}

        {/* ── COMPARE MODE ── */}
        {mode === "compare" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.yellow, marginBottom: 4, textAlign: "center" }}>
                  👩‍🏫 おてほん
                </div>
                <VideoPanel
                  videoSrc={videoSrcA} setVideoSrc={setVideoSrcA}
                  annotations={aAnns} currentTime={timeA}
                  setCurrentTime={setTimeA} duration={durA}
                  setDuration={setDurA} isPlaying={playA}
                  setIsPlaying={setPlayA} speed={speed}
                  onClickVideo={showForm && formSide === "a" ? handleVideoClick : null}
                  label="おてほん" compact
                />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.pink, marginBottom: 4, textAlign: "center" }}>
                  👧 じぶん
                </div>
                <VideoPanel
                  videoSrc={videoSrcB} setVideoSrc={setVideoSrcB}
                  annotations={bAnns} currentTime={timeB}
                  setCurrentTime={setTimeB} duration={durB}
                  setDuration={setDurB} isPlaying={playB}
                  setIsPlaying={setPlayB} speed={speed}
                  onClickVideo={showForm && formSide === "b" ? handleVideoClick : null}
                  label="じぶん" compact
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 4, justifyContent: "center", marginTop: 8, flexWrap: "wrap" }}>
              <Btn onClick={cycleSpeed} small>速さ {speed}x</Btn>
              <Btn onClick={() => { setPlayA(true); setPlayB(true); }} bg={C.accent} small>▶ 同時再生</Btn>
              <Btn onClick={() => { setPlayA(false); setPlayB(false); }} small>⏸ 両方とめる</Btn>
            </div>
            {(videoSrcA || videoSrcB) && (
              <div style={{ display: "flex", gap: 4, justifyContent: "center", marginTop: 6, flexWrap: "wrap" }}>
                <Btn onClick={() => openTextForm("a")} bg={C.yellow} color={C.bg} small>📝 左に解説</Btn>
                <Btn onClick={() => openHighlightForm("a")} bg={C.yellow} color={C.bg} small>⭕ 左を囲む</Btn>
                <Btn onClick={() => openTextForm("b")} bg={C.pink} color={C.bg} small>📝 右に解説</Btn>
                <Btn onClick={() => openHighlightForm("b")} bg={C.pink} color={C.bg} small>⭕ 右を囲む</Btn>
              </div>
            )}
          </>
        )}

        {/* ── ANNOTATION FORM ── */}
        {showForm && (
          <div style={{
            background: C.surface, borderRadius: 14, padding: 16, marginTop: 12,
            border: `1px solid ${C.card}`,
          }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 15, color: C.yellow }}>
              {formType === "text" ? "📝 解説を追加" : "⭕ 人物を囲む"} — {fmt(ct)}
              {mode === "compare" && (
                <span style={{ color: C.muted, fontSize: 11, marginLeft: 6 }}>
                  ({formSide === "a" ? "おてほん" : "じぶん"})
                </span>
              )}
            </h3>

            {/* Person selector */}
            <div style={{ marginBottom: 10 }}>
              <span style={{ fontSize: 12, color: C.muted }}>だれの解説？</span>
              <div style={{ display: "flex", gap: 5, marginTop: 5, flexWrap: "wrap" }}>
                {PERSON_PRESETS.map(p => {
                  const sel = (formType === "text" ? fPerson : hPerson) === p.id;
                  return (
                    <button key={p.id}
                      onClick={() => formType === "text" ? setFPerson(p.id) : setHPerson(p.id)}
                      style={{
                        padding: "5px 12px", borderRadius: 16, fontSize: 13, cursor: "pointer",
                        background: sel ? p.color + "33" : "transparent",
                        border: `2px solid ${sel ? p.color : C.card}`, color: p.color,
                      }}>{p.emoji} {p.label}</button>
                  );
                })}
              </div>
            </div>

            {formType === "text" ? (
              <>
                <input type="text" value={fText} onChange={e => setFText(e.target.value)}
                  placeholder="例：右手をグッと上げる！"
                  autoFocus
                  style={{
                    width: "100%", boxSizing: "border-box", padding: "10px 14px", fontSize: 15,
                    background: C.bg, border: `1px solid ${C.card}`, borderRadius: 8,
                    color: C.text, marginBottom: 10, outline: "none",
                  }} />

                <div style={{ marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: C.muted }}>矢印：</span>
                  <div style={{ display: "flex", gap: 5, marginTop: 4, flexWrap: "wrap" }}>
                    {ARROWS.map(a => (
                      <button key={a.dir} onClick={() => setFArrow(a.dir)} style={{
                        padding: "5px 12px", borderRadius: 6, fontSize: 15, cursor: "pointer",
                        background: fArrow === a.dir ? C.card : "transparent",
                        border: `1px solid ${C.card}`, color: C.text,
                        minWidth: 40, textAlign: "center",
                      }}>{a.label}</button>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: C.muted }}>表示する秒数：{fDur}秒</span>
                  <input type="range" min={1} max={10} step={0.5} value={fDur}
                    onChange={e => setFDur(parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: C.yellow }} />
                </div>
              </>
            ) : (
              <>
                <div style={{ display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                  <div>
                    <span style={{ fontSize: 12, color: C.muted }}>形：</span>
                    <div style={{ display: "flex", gap: 5, marginTop: 4 }}>
                      <Btn onClick={() => setHShape("circle")} bg={hShape === "circle" ? C.card : "transparent"} small>
                        ⭕ まる
                      </Btn>
                      <Btn onClick={() => setHShape("rect")} bg={hShape === "rect" ? C.card : "transparent"} small>
                        ▢ しかく
                      </Btn>
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 120 }}>
                    <span style={{ fontSize: 12, color: C.muted }}>大きさ：{hSize}%</span>
                    <input type="range" min={8} max={40} step={1} value={hSize}
                      onChange={e => setHSize(parseInt(e.target.value))}
                      style={{ width: "100%", accentColor: C.blue }} />
                  </div>
                </div>
                <div style={{ marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: C.muted }}>表示する秒数：{hDur}秒</span>
                  <input type="range" min={1} max={10} step={0.5} value={hDur}
                    onChange={e => setHDur(parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: C.yellow }} />
                </div>
              </>
            )}

            <p style={{ fontSize: 12, color: C.yellow, margin: "0 0 10px" }}>
              👆 動画をタップすると表示位置を変えられます
            </p>

            <div style={{ display: "flex", gap: 8 }}>
              <Btn onClick={saveAnnotation} bg={C.accent} style={{ flex: 1 }}>保存</Btn>
              <Btn onClick={() => setShowForm(false)} style={{ flex: 1 }}>キャンセル</Btn>
            </div>
          </div>
        )}

        {/* ── ANNOTATION LIST ── */}
        {sorted.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.muted }}>
                解説一覧（{sorted.length}件）
              </span>
              <button onClick={clearAll} style={{
                background: "none", border: "none", color: C.accent, fontSize: 11,
                cursor: "pointer", textDecoration: "underline",
              }}>すべて削除</button>
            </div>
            {sorted.map(a => {
              const active = mode === "single"
                ? (currentTime >= a.time && currentTime <= a.time + a.duration) : false;
              return (
                <div key={a.id} onClick={() => {
                  if (mode === "single") setCurrentTime(a.time);
                  else if (a.side === "a") setTimeA(a.time); else setTimeB(a.time);
                }} style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "8px 10px",
                  background: active ? C.card : C.surface, borderRadius: 8, marginBottom: 4,
                  borderLeft: `3px solid ${a.color}`, cursor: "pointer",
                }}>
                  <span style={{ fontSize: 11, color: C.muted, minWidth: 32 }}>{fmt(a.time)}</span>
                  {a.type === "highlight" && <span style={{ fontSize: 12 }}>{a.shape === "circle" ? "⭕" : "▢"}</span>}
                  <PersonBadge person={a.person} small />
                  <span style={{
                    flex: 1, fontSize: 12, color: a.color, overflow: "hidden",
                    textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {a.type === "text"
                      ? (<>{a.arrow ? ARROWS.find(ar => ar.dir === a.arrow)?.label + " " : ""}{a.text}</>)
                      : "ハイライト"}
                  </span>
                  {mode === "compare" && (
                    <span style={{ fontSize: 9, color: C.muted }}>
                      {a.side === "a" ? "左" : "右"}
                    </span>
                  )}
                  <button onClick={e => { e.stopPropagation(); editAnnotation(a); }}
                    style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, padding: 3 }}>
                    ✏️
                  </button>
                  <button onClick={e => { e.stopPropagation(); deleteAnn(a.id); }}
                    style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, padding: 3 }}>
                    🗑
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Saved status */}
        {annotations.length > 0 && (
          <div style={{ textAlign: "center", marginTop: 12, fontSize: 10, color: C.muted }}>
            💾 解説は自動保存されます（同じブラウザで開けば残ります）
          </div>
        )}
      </div>
    </div>
  );
}
