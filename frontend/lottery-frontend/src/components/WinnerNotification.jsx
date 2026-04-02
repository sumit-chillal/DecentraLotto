import { useState, useEffect } from "react";

export default function WinnerNotification({ prize, txHash, round, ticketId, balance, account, onClose }) {
  const [confetti, setConfetti] = useState([]);
  const [step, setStep]         = useState("reveal"); // reveal → balance → done

  useEffect(() => {
    setConfetti(Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 2,
      duration: 2.5 + Math.random() * 2.5,
      color: ["#a855f7","#ec4899","#f59e0b","#10b981","#3b82f6","#f43f5e","#fbbf24"][Math.floor(Math.random() * 7)],
      size: 5 + Math.random() * 8,
      rotate: Math.random() * 360,
    })));

    // Auto-advance to balance view after 2s
    const t = setTimeout(() => setStep("balance"), 2000);
    return () => clearTimeout(t);
  }, []);

  const shortAddr = (a) => a ? `${a.slice(0, 6)}...${a.slice(-4)}` : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md">

      {/* Confetti */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {confetti.map(p => (
          <div key={p.id} className="absolute rounded-sm"
            style={{
              left: `${p.x}%`, top: "-12px",
              width: p.size, height: p.size * 0.55,
              backgroundColor: p.color,
              animation: `confettiFall ${p.duration}s ${p.delay}s linear forwards`,
              transform: `rotate(${p.rotate}deg)`,
            }} />
        ))}
      </div>

      <div className="relative bg-[#0f1220] border border-amber-500/30 rounded-3xl p-8 max-w-md w-full mx-4 text-center shadow-2xl shadow-amber-500/20">
        {/* Glow ring */}
        <div className="absolute inset-0 rounded-3xl border-2 border-amber-400/20 shadow-[inset_0_0_60px_rgba(245,158,11,0.08)]" />

        {/* Close */}
        <button onClick={onClose} className="absolute top-4 right-4 text-white/25 hover:text-white/50 transition text-lg">✕</button>

        {/* Trophy */}
        <div className="text-6xl mb-4 animate-bounce">🏆</div>

        {/* Main message */}
        <h1 className="text-3xl font-black mb-2">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-300">
            You Won!
          </span>
        </h1>
        <p className="text-white/50 text-sm mb-6">Congratulations! You were selected as the winner of Round #{round}</p>

        {/* Prize amount */}
        <div className="bg-gradient-to-br from-amber-500/15 to-orange-500/10 border border-amber-500/30 rounded-2xl p-5 mb-5">
          <div className="text-xs text-amber-400/70 uppercase tracking-widest mb-2">Prize Received</div>
          <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-300">
            {prize} ETH
          </div>
          <div className="text-sm text-white/30 mt-1">
            ≈ ${(parseFloat(prize) * 2480).toFixed(2)} USD
          </div>
        </div>

        {/* Wallet balance panel */}
        {step === "balance" && (
          <div className="bg-emerald-500/8 border border-emerald-500/20 rounded-2xl p-4 mb-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-xs">🦊</div>
                <div className="text-left">
                  <div className="text-xs font-bold text-white/70">MetaMask Wallet</div>
                  <div className="text-[10px] font-mono text-white/35">{shortAddr(account)}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/25 rounded-full px-2.5 py-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] text-emerald-400 font-bold">CREDITED</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/20 rounded-xl p-3 text-left">
                <div className="text-[10px] text-white/30 mb-1">Total Balance</div>
                <div className="text-lg font-black text-white">{balance} ETH</div>
              </div>
              <div className="bg-black/20 rounded-xl p-3 text-left">
                <div className="text-[10px] text-white/30 mb-1">Won This Round</div>
                <div className="text-lg font-black text-emerald-400">+{prize} ETH</div>
              </div>
            </div>

            <div className="mt-3 text-[10px] text-white/25 text-center">
              ✅ Prize transferred automatically by smart contract — no manual steps needed
            </div>
          </div>
        )}

        {/* TX Info */}
        <div className="bg-black/30 rounded-xl p-3 mb-5 text-left">
          <div className="text-[10px] text-white/30 mb-2 uppercase tracking-wider">Transaction Details</div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-white/35">Ticket</span>
              <span className="text-purple-300 font-bold">#{ticketId}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-white/35">Round</span>
              <span className="text-white/60">#{round}</span>
            </div>
            {txHash && (
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-white/35 shrink-0">Tx Hash</span>
                <span className="font-mono text-white/40 truncate">{txHash.slice(0, 18)}...</span>
                <button onClick={() => navigator.clipboard.writeText(txHash)} className="text-white/25 hover:text-white/50 shrink-0">⎘</button>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button onClick={() => window.open(`https://amoy.polygonscan.com/tx/${txHash}`, "_blank")}
            className="flex-1 flex items-center justify-center gap-1.5 bg-white/5 border border-white/10 text-white/55 hover:text-white hover:bg-white/10 py-3 rounded-xl text-sm font-semibold transition">
            🔍 View on Explorer
          </button>
          <button onClick={onClose}
            className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 text-black font-black py-3 rounded-xl text-sm transition shadow-lg shadow-amber-500/30">
            🎉 Awesome!
          </button>
        </div>
      </div>

      <style>{`
        @keyframes confettiFall {
          0%   { transform: translateY(0) rotate(0deg);   opacity: 1; }
          80%  { opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}