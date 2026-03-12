import { useState, useRef, useEffect } from "react";

const STEPS = [
  { id: "welcome", label: "Welcome" },
  { id: "personal", label: "Personal Info" },
  { id: "document", label: "ID Document" },
  { id: "selfie", label: "Selfie Check" },
  { id: "review", label: "AI Review" },
  { id: "done", label: "Complete" },
];

const SYSTEM_PROMPT = `You are a Binance KYC verification assistant. Your role is to guide users through identity verification step by step.

You help with:
- Explaining what documents are needed (passport, national ID, driver's license)
- Advising on photo quality requirements (clear, no glare, all corners visible, not expired)
- Explaining why KYC is required (regulatory compliance, account security)
- Troubleshooting common issues (blurry photos, partial documents, mismatched info)
- Answering questions about verification timelines (usually 1-3 business days)
- Explaining what happens after verification (trading limits increase, withdrawals enabled)

Guidelines:
- Be concise, professional, and reassuring
- Keep responses under 3 sentences unless explaining a complex issue
- Use bullet points for lists
- Always encourage users to ensure document photos are clear and complete
- Never ask for or store actual personal data — remind users to submit documents through official Binance channels only
- If asked about specific account issues, direct them to Binance Support

Current platform: Binance KYC Verification Portal`;

export default function BinanceKYC() {
  const [step, setStep] = useState(0);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I'm your Binance KYC assistant. I'll help guide you through identity verification. What would you like to know, or shall we get started?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: "", country: "", docType: "passport" });
  const [aiChecking, setAiChecking] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const userMsg = text || input.trim();
    if (!userMsg) return;
    setInput("");
    const newMessages = [...messages, { role: "user", content: userMsg }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "I'm having trouble responding. Please try again.";
      setMessages([...newMessages, { role: "assistant", content: reply }]);
    } catch {
      setMessages([...newMessages, { role: "assistant", content: "Connection error. Please check your internet and try again." }]);
    }
    setLoading(false);
  };

  const runAiReview = async () => {
    setAiChecking(true);
    setAiResult(null);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: "You are a KYC document review AI. Respond ONLY with a JSON object.",
          messages: [
            {
              role: "user",
              content: `Review this KYC submission and return JSON only:
{
  "status": "approved" | "pending" | "needs_resubmission",
  "score": <number 0-100>,
  "checks": {
    "identity_match": true/false,
    "document_valid": true/false,
    "liveness_confirmed": true/false,
    "data_consistent": true/false
  },
  "message": "<short 1 sentence result>",
  "next_steps": "<what user should do next>"
}

Submission: name="${formData.name}", country="${formData.country}", docType="${formData.docType}". This is a demo — return realistic but randomized results with ~70% approval rate.`,
            },
          ],
        }),
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || "{}";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setAiResult(parsed);
    } catch {
      setAiResult({ status: "pending", score: 72, checks: { identity_match: true, document_valid: true, liveness_confirmed: false, data_consistent: true }, message: "Manual review required.", next_steps: "Our team will verify your documents within 1-3 business days." });
    }
    setAiChecking(false);
    setStep(5);
  };

  const stepContent = () => {
    switch (step) {
      case 0:
        return (
          <div style={{ textAlign: "center", padding: "2rem 1rem" }}>
            <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>🔐</div>
            <h2 style={{ color: "#F0B90B", fontSize: "1.6rem", marginBottom: "0.5rem", fontFamily: "'DM Serif Display', serif" }}>Identity Verification</h2>
            <p style={{ color: "#aaa", marginBottom: "2rem", lineHeight: 1.6 }}>
              Complete KYC to unlock full trading features, higher withdrawal limits, and enhanced account security on Binance.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", marginBottom: "2rem" }}>
              {[["📋", "3 Steps", "Quick process"], ["🛡️", "Secure", "Bank-grade encryption"], ["⚡", "Fast", "AI-powered review"]].map(([icon, title, sub]) => (
                <div key={title} style={{ background: "#1a1a2e", border: "1px solid #2a2a4a", borderRadius: "12px", padding: "1rem" }}>
                  <div style={{ fontSize: "1.5rem" }}>{icon}</div>
                  <div style={{ color: "#F0B90B", fontWeight: 700, fontSize: "0.9rem" }}>{title}</div>
                  <div style={{ color: "#666", fontSize: "0.75rem" }}>{sub}</div>
                </div>
              ))}
            </div>
            <button onClick={() => setStep(1)} style={btnStyle}>Start Verification →</button>
          </div>
        );

      case 1:
        return (
          <div style={{ padding: "1.5rem" }}>
            <h3 style={{ color: "#F0B90B", marginBottom: "1.5rem", fontFamily: "'DM Serif Display', serif" }}>Personal Information</h3>
            <label style={labelStyle}>Full Legal Name</label>
            <input style={inputStyle} placeholder="As shown on your ID" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
            <label style={labelStyle}>Country of Residence</label>
            <select style={inputStyle} value={formData.country} onChange={e => setFormData({ ...formData, country: e.target.value })}>
              <option value="">Select country...</option>
              {["Singapore", "United States", "United Kingdom", "Germany", "Japan", "Australia", "Canada", "France", "Brazil", "India", "South Korea", "UAE"].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <label style={labelStyle}>Document Type</label>
            <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem" }}>
              {[["passport", "🛂 Passport"], ["national_id", "🪪 National ID"], ["drivers_license", "🚗 Driver's License"]].map(([val, label]) => (
                <button key={val} onClick={() => setFormData({ ...formData, docType: val })} style={{ flex: 1, padding: "0.75rem 0.5rem", borderRadius: "10px", border: `2px solid ${formData.docType === val ? "#F0B90B" : "#2a2a4a"}`, background: formData.docType === val ? "rgba(240,185,11,0.1)" : "#0d0d1a", color: formData.docType === val ? "#F0B90B" : "#888", cursor: "pointer", fontSize: "0.75rem", fontWeight: 600, transition: "all 0.2s" }}>
                  {label}
                </button>
              ))}
            </div>
            <button onClick={() => setStep(2)} disabled={!formData.name || !formData.country} style={{ ...btnStyle, opacity: (!formData.name || !formData.country) ? 0.4 : 1 }}>Continue →</button>
          </div>
        );

      case 2:
        return (
          <div style={{ padding: "1.5rem" }}>
            <h3 style={{ color: "#F0B90B", marginBottom: "0.5rem", fontFamily: "'DM Serif Display', serif" }}>Upload ID Document</h3>
            <p style={{ color: "#888", fontSize: "0.85rem", marginBottom: "1.5rem" }}>Please upload a clear photo of your {formData.docType.replace("_", " ")}.</p>
            <div style={{ border: "2px dashed #2a2a4a", borderRadius: "16px", padding: "3rem 2rem", textAlign: "center", marginBottom: "1.5rem", background: "#0d0d1a", cursor: "pointer", transition: "border-color 0.2s" }}
              onMouseOver={e => e.currentTarget.style.borderColor = "#F0B90B"}
              onMouseOut={e => e.currentTarget.style.borderColor = "#2a2a4a"}>
              <div style={{ fontSize: "3rem", marginBottom: "0.75rem" }}>📄</div>
              <div style={{ color: "#F0B90B", fontWeight: 600, marginBottom: "0.25rem" }}>Drop file here or click to upload</div>
              <div style={{ color: "#555", fontSize: "0.8rem" }}>JPG, PNG or PDF · Max 5MB</div>
            </div>
            <div style={{ background: "#0d1a0d", border: "1px solid #1a3a1a", borderRadius: "10px", padding: "1rem", marginBottom: "1.5rem" }}>
              <div style={{ color: "#4CAF50", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.5rem" }}>✅ Tips for a valid photo</div>
              {["All 4 corners visible", "No glare or shadows", "Text clearly readable", "Document not expired"].map(tip => (
                <div key={tip} style={{ color: "#888", fontSize: "0.8rem", padding: "0.15rem 0" }}>• {tip}</div>
              ))}
            </div>
            <button onClick={() => setStep(3)} style={btnStyle}>Document Uploaded →</button>
          </div>
        );

      case 3:
        return (
          <div style={{ padding: "1.5rem" }}>
            <h3 style={{ color: "#F0B90B", marginBottom: "0.5rem", fontFamily: "'DM Serif Display', serif" }}>Selfie Verification</h3>
            <p style={{ color: "#888", fontSize: "0.85rem", marginBottom: "1.5rem" }}>Take a selfie holding your ID document next to your face.</p>
            <div style={{ border: "2px dashed #2a2a4a", borderRadius: "16px", padding: "2.5rem 2rem", textAlign: "center", marginBottom: "1.5rem", background: "#0d0d1a" }}>
              <div style={{ width: "100px", height: "100px", borderRadius: "50%", border: "3px dashed #F0B90B", margin: "0 auto 1rem", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2.5rem" }}>🤳</div>
              <div style={{ color: "#F0B90B", fontWeight: 600, marginBottom: "0.25rem" }}>Upload Selfie with ID</div>
              <div style={{ color: "#555", fontSize: "0.8rem" }}>Face clearly visible · Good lighting</div>
            </div>
            <div style={{ background: "#1a0d0d", border: "1px solid #3a1a1a", borderRadius: "10px", padding: "1rem", marginBottom: "1.5rem" }}>
              <div style={{ color: "#ff6b6b", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.5rem" }}>⚠️ Avoid these mistakes</div>
              {["Wearing sunglasses or hat", "Covering part of the document", "Blurry or dark image", "Using a photo of a photo"].map(tip => (
                <div key={tip} style={{ color: "#888", fontSize: "0.8rem", padding: "0.15rem 0" }}>• {tip}</div>
              ))}
            </div>
            <button onClick={() => setStep(4)} style={btnStyle}>Selfie Uploaded →</button>
          </div>
        );

      case 4:
        return (
          <div style={{ padding: "1.5rem", textAlign: "center" }}>
            <h3 style={{ color: "#F0B90B", marginBottom: "1rem", fontFamily: "'DM Serif Display', serif" }}>AI Document Review</h3>
            <div style={{ background: "#0d0d1a", border: "1px solid #2a2a4a", borderRadius: "16px", padding: "1.5rem", marginBottom: "1.5rem", textAlign: "left" }}>
              <div style={{ color: "#888", fontSize: "0.8rem", marginBottom: "0.5rem" }}>SUBMISSION SUMMARY</div>
              <div style={{ display: "grid", gap: "0.5rem" }}>
                {[["Name", formData.name], ["Country", formData.country], ["Document", formData.docType.replace(/_/g, " ")], ["Photo ID", "✓ Uploaded"], ["Selfie", "✓ Uploaded"]].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#666", fontSize: "0.85rem" }}>{k}</span>
                    <span style={{ color: "#eee", fontSize: "0.85rem", fontWeight: 500, textTransform: "capitalize" }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
            <p style={{ color: "#888", fontSize: "0.85rem", marginBottom: "1.5rem" }}>Our AI will analyze your documents for authenticity, liveness, and data consistency.</p>
            <button onClick={runAiReview} disabled={aiChecking} style={{ ...btnStyle, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
              {aiChecking ? (
                <>
                  <span style={{ display: "inline-block", width: "14px", height: "14px", border: "2px solid #000", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.7s linear infinite" }}></span>
                  AI Analyzing...
                </>
              ) : "🤖 Run AI Verification"}
            </button>
          </div>
        );

      case 5:
        if (!aiResult) return <div style={{ padding: "2rem", textAlign: "center", color: "#888" }}>Loading result...</div>;
        const statusColors = { approved: "#4CAF50", pending: "#F0B90B", needs_resubmission: "#ff6b6b" };
        const statusIcons = { approved: "✅", pending: "⏳", needs_resubmission: "❌" };
        const color = statusColors[aiResult.status] || "#F0B90B";
        return (
          <div style={{ padding: "1.5rem" }}>
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <div style={{ fontSize: "3.5rem", marginBottom: "0.5rem" }}>{statusIcons[aiResult.status]}</div>
              <div style={{ color, fontSize: "1.3rem", fontWeight: 800, fontFamily: "'DM Serif Display', serif", textTransform: "capitalize" }}>
                {aiResult.status?.replace(/_/g, " ")}
              </div>
              <div style={{ color: "#888", fontSize: "0.85rem", marginTop: "0.25rem" }}>{aiResult.message}</div>
            </div>
            <div style={{ background: "#0d0d1a", border: `1px solid ${color}33`, borderRadius: "14px", padding: "1.25rem", marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <span style={{ color: "#888", fontSize: "0.8rem" }}>CONFIDENCE SCORE</span>
                <span style={{ color, fontWeight: 700 }}>{aiResult.score}/100</span>
              </div>
              <div style={{ background: "#1a1a2e", borderRadius: "100px", height: "8px", overflow: "hidden", marginBottom: "1.25rem" }}>
                <div style={{ background: `linear-gradient(90deg, ${color}, ${color}99)`, height: "100%", width: `${aiResult.score}%`, borderRadius: "100px", transition: "width 1s ease" }}></div>
              </div>
              <div style={{ display: "grid", gap: "0.6rem" }}>
                {Object.entries(aiResult.checks || {}).map(([check, passed]) => (
                  <div key={check} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ color: "#888", fontSize: "0.82rem", textTransform: "capitalize" }}>{check.replace(/_/g, " ")}</span>
                    <span style={{ color: passed ? "#4CAF50" : "#ff6b6b", fontWeight: 600, fontSize: "0.82rem" }}>{passed ? "✓ Pass" : "✗ Fail"}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: "#0d1420", border: "1px solid #1a2a3a", borderRadius: "12px", padding: "1rem", marginBottom: "1.5rem" }}>
              <div style={{ color: "#4a9eff", fontWeight: 600, fontSize: "0.82rem", marginBottom: "0.3rem" }}>📌 Next Steps</div>
              <div style={{ color: "#aaa", fontSize: "0.82rem", lineHeight: 1.5 }}>{aiResult.next_steps}</div>
            </div>
            <button onClick={() => { setStep(0); setAiResult(null); setFormData({ name: "", country: "", docType: "passport" }); setMessages([{ role: "assistant", content: "Welcome back! Need help with another verification or have questions?" }]); }} style={{ ...btnStyle, background: "transparent", border: "1px solid #F0B90B", color: "#F0B90B" }}>Start New Verification</button>
          </div>
        );

      default: return null;
    }
  };

  const quickQuestions = [
    "What documents do I need?",
    "How long does KYC take?",
    "Why was I rejected?",
    "Is my data safe?",
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Sora:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #060612; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0d0d1a; }
        ::-webkit-scrollbar-thumb { background: #2a2a4a; border-radius: 4px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
        .msg-enter { animation: fadeIn 0.3s ease; }
      `}</style>
      <div style={{ fontFamily: "'Sora', sans-serif", minHeight: "100vh", background: "#060612", color: "#eee", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
        
        {/* Header */}
        <div style={{ width: "100%", maxWidth: "900px", display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" }}>
          <div style={{ width: "38px", height: "38px", background: "#F0B90B", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", fontWeight: 900, color: "#000" }}>B</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.02em" }}>Binance <span style={{ color: "#F0B90B" }}>KYC Portal</span></div>
            <div style={{ color: "#555", fontSize: "0.7rem" }}>AI-Assisted Verification</div>
          </div>
          <div style={{ marginLeft: "auto", background: "#0d1a0d", border: "1px solid #1a3a1a", borderRadius: "100px", padding: "0.3rem 0.75rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <div style={{ width: "6px", height: "6px", background: "#4CAF50", borderRadius: "50%", animation: "pulse 2s infinite" }}></div>
            <span style={{ color: "#4CAF50", fontSize: "0.72rem", fontWeight: 600 }}>AI Online</span>
          </div>
        </div>

        {/* Main layout */}
        <div style={{ width: "100%", maxWidth: "900px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", alignItems: "start" }}>
          
          {/* Left: KYC Steps */}
          <div style={{ background: "#0d0d1a", border: "1px solid #1a1a3a", borderRadius: "20px", overflow: "hidden" }}>
            {/* Step progress */}
            <div style={{ padding: "1.25rem", borderBottom: "1px solid #1a1a3a" }}>
              <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                {STEPS.slice(1, 6).map((s, i) => {
                  const actualStep = i + 1;
                  const active = step === actualStep;
                  const done = step > actualStep;
                  return (
                    <div key={s.id} style={{ display: "flex", alignItems: "center", flex: i < 4 ? 1 : "none" }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.25rem" }}>
                        <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: done ? "#F0B90B" : active ? "rgba(240,185,11,0.15)" : "#1a1a2e", border: `2px solid ${done || active ? "#F0B90B" : "#2a2a4a"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700, color: done ? "#000" : active ? "#F0B90B" : "#444", transition: "all 0.3s" }}>
                          {done ? "✓" : actualStep}
                        </div>
                        <div style={{ color: active ? "#F0B90B" : done ? "#888" : "#444", fontSize: "0.6rem", whiteSpace: "nowrap" }}>{s.label}</div>
                      </div>
                      {i < 4 && <div style={{ flex: 1, height: "2px", background: done ? "#F0B90B" : "#1a1a2e", margin: "0 0.2rem 1.2rem", transition: "background 0.3s" }}></div>}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ minHeight: "420px" }}>
              {stepContent()}
            </div>
          </div>

          {/* Right: AI Chat */}
          <div style={{ background: "#0d0d1a", border: "1px solid #1a1a3a", borderRadius: "20px", display: "flex", flexDirection: "column", height: "560px" }}>
            <div style={{ padding: "1.1rem 1.25rem", borderBottom: "1px solid #1a1a3a", display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "linear-gradient(135deg, #F0B90B, #d4a200)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem" }}>🤖</div>
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>KYC Assistant</div>
                <div style={{ color: "#4CAF50", fontSize: "0.7rem" }}>● Always available</div>
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: "auto", padding: "1rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {messages.map((m, i) => (
                <div key={i} className="msg-enter" style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                  <div style={{ maxWidth: "82%", background: m.role === "user" ? "linear-gradient(135deg, #F0B90B, #d4a200)" : "#1a1a2e", color: m.role === "user" ? "#000" : "#ddd", borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px", padding: "0.7rem 0.9rem", fontSize: "0.82rem", lineHeight: 1.55, fontWeight: m.role === "user" ? 500 : 400 }}>
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display: "flex", gap: "4px", padding: "0.5rem 0.75rem", background: "#1a1a2e", borderRadius: "12px", width: "fit-content" }}>
                  {[0, 1, 2].map(i => <div key={i} style={{ width: "6px", height: "6px", background: "#F0B90B", borderRadius: "50%", animation: `pulse 1.2s ease ${i * 0.2}s infinite` }}></div>)}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick questions */}
            {messages.length <= 2 && (
              <div style={{ padding: "0 1rem", display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {quickQuestions.map(q => (
                  <button key={q} onClick={() => sendMessage(q)} style={{ background: "#1a1a2e", border: "1px solid #2a2a4a", borderRadius: "100px", padding: "0.35rem 0.75rem", color: "#aaa", fontSize: "0.72rem", cursor: "pointer", transition: "all 0.2s" }}
                    onMouseOver={e => { e.currentTarget.style.borderColor = "#F0B90B"; e.currentTarget.style.color = "#F0B90B"; }}
                    onMouseOut={e => { e.currentTarget.style.borderColor = "#2a2a4a"; e.currentTarget.style.color = "#aaa"; }}>
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div style={{ padding: "0.85rem 1rem", borderTop: "1px solid #1a1a3a", display: "flex", gap: "0.5rem" }}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder="Ask about KYC..."
                style={{ flex: 1, background: "#1a1a2e", border: "1px solid #2a2a4a", borderRadius: "10px", padding: "0.6rem 0.9rem", color: "#eee", fontSize: "0.82rem", outline: "none", fontFamily: "'Sora', sans-serif" }}
              />
              <button onClick={() => sendMessage()} disabled={loading || !input.trim()} style={{ background: "#F0B90B", border: "none", borderRadius: "10px", width: "38px", height: "38px", cursor: "pointer", fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center", opacity: (!input.trim() || loading) ? 0.4 : 1, transition: "opacity 0.2s" }}>➤</button>
            </div>
          </div>
        </div>

        <div style={{ color: "#333", fontSize: "0.7rem", marginTop: "1.25rem", textAlign: "center" }}>
          This is a demo application. Do not submit real personal documents. For actual KYC, visit binance.com
        </div>
      </div>
    </>
  );
}

const btnStyle = {
  width: "100%",
  padding: "0.85rem",
  background: "linear-gradient(135deg, #F0B90B, #d4a200)",
  border: "none",
  borderRadius: "12px",
  color: "#000",
  fontWeight: 700,
  fontSize: "0.9rem",
  cursor: "pointer",
  fontFamily: "'Sora', sans-serif",
  transition: "opacity 0.2s",
};

const labelStyle = {
  display: "block",
  color: "#888",
  fontSize: "0.75rem",
  fontWeight: 600,
  marginBottom: "0.4rem",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};

const inputStyle = {
  width: "100%",
  background: "#0d0d1a",
  border: "1px solid #2a2a4a",
  borderRadius: "10px",
  padding: "0.7rem 0.9rem",
  color: "#eee",
  fontSize: "0.85rem",
  marginBottom: "1.25rem",
  outline: "none",
  fontFamily: "'Sora', sans-serif",
  appearance: "none",
};
