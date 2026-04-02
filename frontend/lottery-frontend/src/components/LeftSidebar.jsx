import { useState } from "react";

const FRAUD_WALLETS = [
  { addr: "0xBOT1...1111", score: 100, risk: "CRITICAL", color: "text-red-400",    bar: "bg-red-500",    bg: "bg-red-500/10 border-red-500/20",       flags: ["Entries too fast (2s avg)", "5 entries in 1 round", "Max entries immediately"] },
  { addr: "0xBOT2...2222", score: 75,  risk: "HIGH",     color: "text-orange-400", bar: "bg-orange-500", bg: "bg-orange-500/10 border-orange-500/20", flags: ["Entries too fast (10s avg)", "Entered 5 rounds rapidly"] },
  { addr: "0xSUSP...3333", score: 50,  risk: "MEDIUM",   color: "text-amber-400",  bar: "bg-amber-500",  bg: "bg-amber-500/10 border-amber-500/20",   flags: ["Entries too fast (1s avg)"] },
];

const TYPE_ICON = { buy: "🎟️", win: "🏆", round: "🔄", system: "⚙️", entry: "🎟️", winner: "🏆", pending: "⏳" };
const TYPE_COLOR = { buy: "bg-purple-500/15", win: "bg-amber-500/15", round: "bg-blue-500/15", system: "bg-white/5", entry: "bg-purple-500/15", winner: "bg-amber-500/15", pending: "bg-yellow-500/15" };

export default function LeftSidebar({ activities, txFeed, players, shortAddr }) {
  const [expandedWallet, setExpandedWallet] = useState(null);
  const [showFraudDetail, setShowFraudDetail] = useState(false);

  return (
    <div className="space-y-4">

      {/* Live Activity */}
      <div className="bg-white/3 border border-white/8 rounded-2xl p-3">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
          <span className="text-xs font-bold">Live Activity</span>
          <span className="ml-auto text-[10px] text-white/25 bg-white/5 px-1.5 py-0.5 rounded-full">{activities.length}</span>
        </div>
        <div className="space-y-2.5 max-h-48 overflow-y-auto">
          {activities.map((a) => (
            <div key={a.id} className="flex items-start gap-2">
              <div className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] shrink-0 ${TYPE_COLOR[a.type] || "bg-white/5"}`}>
                {TYPE_ICON[a.type] || "📌"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-white/65 leading-tight">{a.text}</div>
                <div className="text-[9px] text-white/25 mt-0.5">{a.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fraud Detection */}
      <div className="bg-white/3 border border-white/8 rounded-2xl p-3">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1.5">
            <span className="text-sm">🛡️</span>
            <span className="text-xs font-bold">Fraud Detection</span>
          </div>
          <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full font-bold">Active</span>
        </div>
        <div className="text-[9px] text-white/25 mb-3">AI rule-based analysis</div>

        <div className="grid grid-cols-3 gap-1 mb-3">
          {[{ l: "Scanned", v: "5", c: "text-white" }, { l: "Flagged", v: "3", c: "text-red-400" }, { l: "Clean", v: "2", c: "text-emerald-400" }].map(s => (
            <div key={s.l} className="bg-black/20 rounded-lg p-1.5 text-center">
              <div className={`text-base font-black ${s.c}`}>{s.v}</div>
              <div className="text-[9px] text-white/30">{s.l}</div>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 mb-2">
          {FRAUD_WALLETS.map(w => (
            <div key={w.addr}>
              <button onClick={() => setExpandedWallet(expandedWallet === w.addr ? null : w.addr)}
                className={`w-full p-2 rounded-lg border text-left ${w.bg} transition`}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-mono text-white/60">{w.addr}</span>
                  <span className={`text-[9px] font-black ${w.color}`}>{w.risk}</span>
                </div>
                <div className="h-1 bg-black/30 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${w.bar}`} style={{ width: `${w.score}%` }} />
                </div>
                <div className="text-[9px] text-white/25 mt-0.5">Score: {w.score}/100 · {expandedWallet === w.addr ? "▲" : "▼"} flags</div>
              </button>
              {expandedWallet === w.addr && (
                <div className="mt-1 bg-black/20 rounded-lg p-2 space-y-1">
                  {w.flags.map((f, i) => (
                    <div key={i} className="text-[10px] text-white/45 flex gap-1"><span className="text-red-400">→</span>{f}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {showFraudDetail && (
          <div className="bg-black/20 rounded-lg p-2 mb-2 space-y-1">
            <div className="text-[10px] font-bold text-white/40 mb-1">Detection Rules:</div>
            {[["⚡ Speed", "avg entry < 30s = bot"], ["🔄 Freq", "4+ same round = suspicious"], ["📊 Multi", "4+ rounds fast = automated"], ["🆕 New", "max entries instantly = Sybil"]].map(([r, d]) => (
              <div key={r} className="flex gap-1.5 text-[10px]">
                <span className="text-white/40 shrink-0 w-16">{r}</span>
                <span className="text-white/25">{d}</span>
              </div>
            ))}
          </div>
        )}

        <button onClick={() => setShowFraudDetail(!showFraudDetail)}
          className="w-full text-[10px] bg-white/5 hover:bg-white/8 border border-white/8 text-white/40 hover:text-white/60 py-1.5 rounded-lg transition">
          {showFraudDetail ? "↑ Hide Details" : "View Details →"}
        </button>
      </div>

    </div>
  );
}