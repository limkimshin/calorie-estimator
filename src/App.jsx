import { useState, useRef } from "react";

const palette = {
  purple: "#6C47FF",
  pink: "#FF4D9E",
  orange: "#FF6B35",
  green: "#00C48C",
  red: "#FF4757",
  yellow: "#FFB800",
  bg: "#F4F2FF",
  card: "#FFFFFF",
  text: "#1A1A2E",
  muted: "#8A8AA3",
  border: "#E8E6F4",
};

const kcalColor = (n) => n < 200 ? palette.green : n < 500 ? palette.orange : palette.red;

const confidenceMeta = {
  low:    { color: palette.red,    bg: "#FFF0F0", label: "Low confidence"    },
  medium: { color: palette.yellow, bg: "#FFFBEC", label: "Medium confidence" },
  high:   { color: palette.green,  bg: "#EDFFF8", label: "High confidence"   },
};

const itemAccents = [palette.purple, palette.pink, palette.orange, palette.green, "#3B82F6", "#F59E0B"];

function Pill({ color, bg, children }) {
  return (
    <span style={{
      display: "inline-block",
      padding: "4px 12px",
      borderRadius: 999,
      background: bg,
      color,
      fontWeight: 700,
      fontSize: 12,
      letterSpacing: "0.4px",
    }}>{children}</span>
  );
}

export default function CalorieEstimator() {
  const [mode, setMode] = useState("text");
  const [description, setDescription] = useState("");
  const [imgData, setImgData] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileRef = useRef();

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImgData({ base64: reader.result.split(",")[1], mediaType: file.type });
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImgData({ base64: reader.result.split(",")[1], mediaType: file.type });
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const canSubmit = mode === "text" ? description.trim().length > 0 : !!imgData;

  const estimate = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const prompt = `You are a nutrition expert. Analyze this food and estimate calories.
Return ONLY a raw JSON object — no markdown, no backticks, no explanation — in this exact format:
{
  "totalCalories": number,
  "items": [
    { "name": "Food item name", "portion": "estimated portion size", "calories": number }
  ],
  "confidence": "low" | "medium" | "high",
  "notes": "1-2 sentence helpful note about the estimate"
}`;

      const userContent = mode === "text"
        ? `${prompt}\n\nFood description: ${description}`
        : [
            { type: "image", source: { type: "base64", media_type: imgData.mediaType, data: imgData.base64 } },
            { type: "text", text: prompt }
          ];

      const resp = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: userContent }],
        }),
      });

      const data = await resp.json();
      const raw = data.content.map(b => b.text || "").join("").replace(/```json|```/g, "").trim();
      setResult(JSON.parse(raw));
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setDescription("");
    setImgData(null);
    setPreview(null);
    setError(null);
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: palette.bg,
      fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
      padding: "32px 16px",
      boxSizing: "border-box",
    }}>

      {/* Decorative blobs */}
      <div style={{ position: "fixed", top: -80, right: -80, width: 280, height: 280, borderRadius: "50%", background: "rgba(108,71,255,0.12)", pointerEvents: "none" }} />
      <div style={{ position: "fixed", bottom: -60, left: -60, width: 220, height: 220, borderRadius: "50%", background: "rgba(255,77,158,0.1)", pointerEvents: "none" }} />

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{
          display: "inline-block",
          background: "linear-gradient(135deg, #6C47FF, #FF4D9E)",
          borderRadius: 16,
          width: 52,
          height: 52,
          marginBottom: 14,
        }}>
          <svg viewBox="0 0 52 52" width="52" height="52" fill="none">
            <circle cx="26" cy="20" r="9" fill="white" opacity="0.9"/>
            <rect x="14" y="32" width="24" height="4" rx="2" fill="white" opacity="0.7"/>
            <rect x="18" y="38" width="16" height="3" rx="1.5" fill="white" opacity="0.5"/>
          </svg>
        </div>
        <h1 style={{
          margin: "0 0 6px",
          fontSize: 28,
          fontWeight: 900,
          color: palette.text,
          letterSpacing: "-0.8px",
        }}>
          Calorie <span style={{ color: palette.purple }}>Estimator</span>
        </h1>
        <p style={{ color: palette.muted, margin: 0, fontSize: 14, fontWeight: 500 }}>
          Describe your meal or upload a photo — we handle the math.
        </p>
      </div>

      {/* Card */}
      <div style={{
        maxWidth: 500,
        margin: "0 auto",
        background: palette.card,
        borderRadius: 24,
        padding: 28,
        boxShadow: "0 8px 40px rgba(108,71,255,0.10)",
        border: `1px solid ${palette.border}`,
      }}>

        {!result ? (
          <>
            {/* Mode Toggle */}
            <div style={{
              display: "flex",
              background: palette.bg,
              borderRadius: 14,
              padding: 4,
              marginBottom: 24,
              gap: 4,
            }}>
              {[["text","Describe"], ["photo","Upload Photo"]].map(([m, label]) => (
                <button key={m} onClick={() => { setMode(m); setError(null); }} style={{
                  flex: 1,
                  padding: "10px 0",
                  borderRadius: 10,
                  border: "none",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: 13,
                  letterSpacing: "0.2px",
                  transition: "all 0.18s",
                  background: mode === m
                    ? "linear-gradient(135deg, #6C47FF, #FF4D9E)"
                    : "transparent",
                  color: mode === m ? "white" : palette.muted,
                  boxShadow: mode === m ? "0 4px 14px rgba(108,71,255,0.28)" : "none",
                }}>{label}</button>
              ))}
            </div>

            {/* Text Input */}
            {mode === "text" ? (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: palette.muted, letterSpacing: "0.6px", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
                  Food Description
                </label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="e.g. A bowl of chicken fried rice with vegetables and a side of spring rolls..."
                  rows={4}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "14px 16px",
                    borderRadius: 14,
                    border: `2px solid ${palette.border}`,
                    fontSize: 14,
                    resize: "vertical",
                    outline: "none",
                    fontFamily: "inherit",
                    color: palette.text,
                    background: "#FAFAFA",
                    lineHeight: 1.6,
                    transition: "border-color 0.18s",
                  }}
                  onFocus={e => e.target.style.borderColor = palette.purple}
                  onBlur={e => e.target.style.borderColor = palette.border}
                />
              </div>
            ) : (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: palette.muted, letterSpacing: "0.6px", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
                  Food Photo
                </label>
                <div
                  onDrop={handleDrop}
                  onDragOver={e => e.preventDefault()}
                  onClick={() => fileRef.current.click()}
                  style={{
                    border: `2px dashed #C4B5FD`,
                    borderRadius: 14,
                    padding: 20,
                    textAlign: "center",
                    cursor: "pointer",
                    background: "#F8F5FF",
                    minHeight: 160,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    transition: "background 0.18s",
                  }}
                >
                  {preview ? (
                    <img src={preview} alt="uploaded food" style={{
                      maxHeight: 200, maxWidth: "100%", borderRadius: 10, objectFit: "cover"
                    }} />
                  ) : (
                    <>
                      <div style={{
                        width: 44, height: 44, borderRadius: 12,
                        background: "linear-gradient(135deg, #6C47FF22, #FF4D9E22)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21,15 16,10 5,21"/>
                        </svg>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: palette.purple }}>
                        Click or drag to upload
                      </div>
                      <div style={{ color: palette.muted, fontSize: 12 }}>JPG, PNG, WEBP</div>
                    </>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
                </div>
              </div>
            )}

            {error && (
              <div style={{
                marginTop: 14, padding: "12px 16px",
                background: "#FFF0F0", color: palette.red,
                borderRadius: 10, fontSize: 13, fontWeight: 600,
                border: "1px solid #FECDD3",
              }}>{error}</div>
            )}

            <button
              onClick={estimate}
              disabled={!canSubmit || loading}
              style={{
                marginTop: 20, width: "100%",
                padding: "15px 0", borderRadius: 14, border: "none",
                cursor: canSubmit && !loading ? "pointer" : "not-allowed",
                background: canSubmit && !loading
                  ? "linear-gradient(135deg, #6C47FF, #FF4D9E)"
                  : "#E8E6F4",
                color: canSubmit && !loading ? "white" : palette.muted,
                fontWeight: 800, fontSize: 15, letterSpacing: "0.2px",
                boxShadow: canSubmit && !loading ? "0 6px 20px rgba(108,71,255,0.30)" : "none",
                transition: "all 0.18s",
              }}
            >
              {loading ? "Analyzing..." : "Estimate Calories"}
            </button>

            {loading && (
              <div style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <div style={{
                  width: 8, height: 8, borderRadius: "50%", background: palette.purple,
                  animation: "bounce 1s infinite",
                }} />
                <div style={{
                  width: 8, height: 8, borderRadius: "50%", background: palette.pink,
                  animation: "bounce 1s 0.15s infinite",
                }} />
                <div style={{
                  width: 8, height: 8, borderRadius: "50%", background: palette.orange,
                  animation: "bounce 1s 0.3s infinite",
                }} />
                <span style={{ color: palette.muted, fontSize: 13, fontWeight: 600, marginLeft: 4 }}>
                  Calculating nutrition...
                </span>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Total */}
            <div style={{
              borderRadius: 18,
              background: "linear-gradient(135deg, #6C47FF, #FF4D9E)",
              padding: "24px 20px",
              textAlign: "center",
              marginBottom: 20,
              position: "relative",
              overflow: "hidden",
            }}>
              <div style={{ position: "absolute", top: -20, right: -20, width: 100, height: 100, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
              <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.7)", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: 4 }}>
                Total Estimated
              </div>
              <div style={{ fontSize: 60, fontWeight: 900, color: "white", lineHeight: 1, letterSpacing: "-2px" }}>
                {result.totalCalories.toLocaleString()}
              </div>
              <div style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", fontWeight: 600, marginTop: 4 }}>
                kilocalories
              </div>
            </div>

            {/* Breakdown */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: palette.muted, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 10 }}>
                Breakdown
              </div>
              {result.items.map((item, i) => {
                const accent = itemAccents[i % itemAccents.length];
                const pct = Math.round((item.calories / result.totalCalories) * 100);
                return (
                  <div key={i} style={{
                    padding: "12px 14px",
                    marginBottom: 8,
                    background: "#FAFAFA",
                    borderRadius: 12,
                    borderLeft: `4px solid ${accent}`,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: palette.text }}>{item.name}</div>
                        <div style={{ fontSize: 12, color: palette.muted, marginTop: 2 }}>{item.portion}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 800, fontSize: 15, color: kcalColor(item.calories) }}>
                          {item.calories} kcal
                        </div>
                        <div style={{ fontSize: 11, color: palette.muted, marginTop: 2 }}>{pct}%</div>
                      </div>
                    </div>
                    {/* Mini bar */}
                    <div style={{ height: 4, background: palette.border, borderRadius: 999, overflow: "hidden" }}>
                      <div style={{
                        height: "100%",
                        width: `${Math.max(pct, 4)}%`,
                        background: accent,
                        borderRadius: 999,
                        transition: "width 0.5s ease",
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Confidence */}
            {(() => {
              const meta = confidenceMeta[result.confidence] || confidenceMeta.medium;
              return (
                <div style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "11px 14px",
                  background: meta.bg,
                  borderRadius: 12, marginBottom: 12,
                }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: meta.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: meta.color }}>{meta.label}</span>
                </div>
              );
            })()}

            {/* Notes */}
            {result.notes && (
              <div style={{
                padding: "12px 14px",
                background: "#FFFBEC",
                borderRadius: 12,
                fontSize: 13,
                color: "#78350F",
                marginBottom: 20,
                lineHeight: 1.6,
                borderLeft: `3px solid ${palette.yellow}`,
              }}>
                {result.notes}
              </div>
            )}

            <button onClick={reset} style={{
              width: "100%", padding: "14px 0",
              borderRadius: 14, border: `2px solid ${palette.border}`,
              background: "white", color: palette.text,
              fontWeight: 700, fontSize: 14, cursor: "pointer",
              transition: "all 0.18s",
            }}
              onMouseEnter={e => { e.target.style.borderColor = palette.purple; e.target.style.color = palette.purple; }}
              onMouseLeave={e => { e.target.style.borderColor = palette.border; e.target.style.color = palette.text; }}
            >
              Analyze Another Meal
            </button>
          </>
        )}
      </div>

      <p style={{ textAlign: "center", color: palette.muted, fontSize: 12, marginTop: 24 }}>
        Estimates are approximate. Consult a nutritionist for personalized dietary advice.
      </p>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); opacity: 1; }
          50% { transform: translateY(-6px); opacity: 0.6; }
        }
      `}</style>
    </div>
  );
}