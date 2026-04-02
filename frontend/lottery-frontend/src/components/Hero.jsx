import { useState, useEffect } from "react";

export default function Hero({ prizePool, onEnter, account, loading, lotteryState }) {
  const [timeLeft, setTimeLeft] = useState({ days: "02", hours: "14", mins: "36", secs: "48" });

  useEffect(() => {
    const end = Date.now() + 2 * 24 * 60 * 60 * 1000 + 14 * 60 * 60 * 1000 + 36 * 60 * 1000;
    const timer = setInterval(() => {
      const diff = end - Date.now();
      if (diff <= 0) return clearInterval(timer);
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft({
        days: String(d).padStart(2, "0"),
        hours: String(h).padStart(2, "0"),
        mins: String(m).padStart(2, "0"),
        secs: String(s).padStart(2, "0"),
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const usdValue = (parseFloat(prizePool) * 2480).toFixed(2);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="relative rounded-3xl overflow-hidden border border-white/8 bg-gradient-to-br from-[#0f1220] via-[#11152a] to-[#0a0d1a] p-8 md:p-12">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-20 pointer-events-none">
          <div className="absolute top-8 right-8 w-64 h-64 bg-purple-500 rounded-full blur-3xl" />
          <div className="absolute bottom-8 right-24 w-48 h-48 bg-pink-500 rounded-full blur-3xl" />
        </div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%239C92AC%22 fill-opacity=%220.02%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-30" />

        <div className="relative flex flex-col md:flex-row gap-8 items-start md:items-center justify-between">
          {/* Left: Heading */}
          <div className="flex-1">
            <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-full px-3 py-1 text-xs text-purple-300 font-semibold mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              ROUND OPEN — ENTRIES ACCEPTED
            </div>

            <h1 className="text-4xl md:text-5xl font-black mb-3 leading-tight">
              Win the Decentralized{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-amber-400">
                Jackpot 🎰
              </span>
            </h1>
            <p className="text-white/50 text-lg mb-6">
              Provably fair. Fully transparent. Powered by blockchain.
            </p>

            <div className="flex gap-3 flex-wrap">
              <button
                onClick={onEnter}
                disabled={loading || !account || lotteryState !== "OPEN"}
                className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:from-gray-700 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-bold px-6 py-3 rounded-2xl transition-all duration-200 shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:scale-105 text-sm"
              >
                🎟️ {loading ? "Processing..." : "Enter the Lottery"}
              </button>
              <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white font-semibold px-6 py-3 rounded-2xl transition-all text-sm">
                ▶ How it Works
              </button>
            </div>
          </div>

          {/* Right: Prize + Timer */}
          <div className="flex flex-col gap-4 min-w-[280px]">
            {/* Prize Pool */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur">
              <div className="text-xs text-white/40 uppercase tracking-widest mb-2">Current Prize Pool</div>
              <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-400 drop-shadow">
                {prizePool || "0.00"} ETH
              </div>
              <div className="text-sm text-white/30 mt-1">≈${usdValue} USD</div>
            </div>

            {/* Countdown */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur">
              <div className="text-xs text-white/40 uppercase tracking-widest mb-3 flex items-center gap-2">
                <span>⏱</span> Next Draw In
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[["Days", timeLeft.days], ["Hours", timeLeft.hours], ["Min", timeLeft.mins], ["Sec", timeLeft.secs]].map(([label, val]) => (
                  <div key={label} className="bg-white/5 rounded-xl p-2 text-center">
                    <div className="text-xl font-black text-white">{val}</div>
                    <div className="text-[10px] text-white/30 uppercase tracking-wider">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}