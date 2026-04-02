import { useState, useEffect } from "react";

const DUMMY_ADDRS = [
  "0xA12...98F", "0xB45...21C", "0xC89...77D",
  "0xD22...11A", "0xE56...44B", "0xF78...33C",
  "0x1A3...55E", "0x2B4...66F", "0x3C5...77G",
];

export default function WinnerAnimation({ winner, players, shortAddr, onClose }) {
  const [displayAddr, setDisplayAddr] = useState(DUMMY_ADDRS[0]);
  const [phase, setPhase] = useState("fast"); // fast → slow → stopped

  useEffect(() => {
    // Fast spin phase
    let interval = setInterval(() => {
      setDisplayAddr(DUMMY_ADDRS[Math.floor(Math.random() * DUMMY_ADDRS.length)]);
    }, 80);

    // Slow down after 1.5s
    const slowTimer = setTimeout(() => {
      clearInterval(interval);
      setPhase("slow");
      interval = setInterval(() => {
        setDisplayAddr(DUMMY_ADDRS[Math.floor(Math.random() * DUMMY_ADDRS.length)]);
      }, 300);

      // Stop after 1s more → show real winner
      const stopTimer = setTimeout(() => {
        clearInterval(interval);
        setPhase("stopped");
        setDisplayAddr(shortAddr(winner) || "0x39f...2266");
      }, 1000);

      return () => clearTimeout(stopTimer);
    }, 1500);

    return () => {
      clearInterval(interval);
      clearTimeout(slowTimer);
    };
  }, [winner, shortAddr]);

  // Generate confetti once
  const [confetti] = useState(() =>
    Array.from({ length: 45 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 1.5,
      duration: 2.5 + Math.random() * 2,
      color: ["#a855f7","#ec4899","#f59e0b","#10b981","#3b82f6","#f43f5e"][Math.floor(Math.random() * 6)],
      size: 5 + Math.random() * 8,
      rotate: Math.random() * 360,
    }))
  );

  const openExplorer = () => {
    // Opens Hardhat local explorer (or polygonscan on testnet)
    window.open("http://localhost:8545", "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md">

      {/* Confetti */}
      {phase === "stopped" && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {confetti.map((p) => (
            <div
              key={p.id}
              className="absolute rounded-sm"
              style={{
                left: `${p.x}%`,
                top: "-12px",
                width: p.size,
                height: p.size * 0.55,
                backgroundColor: p.color,
                animation: `confettiFall ${p.duration}s ${p.delay}s linear forwards`,
                transform: `rotate(${p.rotate}deg)`,
              }}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <div className="relative bg-[#0f1220] border border-white/10 rounded-3xl p-8 max-w-md w-full mx-4 text-center shadow-2xl shadow-purple-500/20">

        {/* Close X */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/30 hover:text-white/60 transition text-lg leading-none"
        >
          ✕
        </button>

        {/* Icon */}
        <div className={`text-5xl mb-3 transition-all duration-500 ${phase === "stopped" ? "scale-125" : "animate-bounce"}`}>
          🎰
        </div>

        {/* Title */}
        <h2 className="text-2xl font-black mb-6 text-white">
          {phase === "stopped" ? "🎉 Winner Selected!" : "Drawing Winner..."}
        </h2>

        {/* Slot machine */}
        <div className="bg-black/40 border border-purple-500/30 rounded-2xl p-5 mb-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/30 pointer-events-none z-10" />

          {/* Addresses above */}
          <div className="space-y-1.5 mb-3 opacity-25">
            {DUMMY_ADDRS.slice(0, 2).map((a, i) => (
              <div key={i} className="text-sm font-mono text-white py-1">{a}</div>
            ))}
          </div>

          {/* Center winner slot */}
          <div className={`relative z-20 text-xl font-black font-mono py-4 px-4 rounded-xl border transition-all duration-500 ${
            phase === "stopped"
              ? "text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-pink-300 bg-purple-500/15 border-purple-400/50 scale-110 shadow-lg shadow-purple-500/30"
              : "text-white bg-white/5 border-white/10 scale-100"
          }`}
          style={phase === "stopped" ? { WebkitTextFillColor: "transparent" } : {}}>
            {phase === "stopped" ? (
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-pink-300">
                {displayAddr}
              </span>
            ) : (
              displayAddr
            )}
          </div>

          {/* Addresses below */}
          <div className="space-y-1.5 mt-3 opacity-25">
            {DUMMY_ADDRS.slice(3, 5).map((a, i) => (
              <div key={i} className="text-sm font-mono text-white py-1">{a}</div>
            ))}
          </div>

          {/* Glow overlay when stopped */}
          {phase === "stopped" && (
            <div className="absolute inset-0 pointer-events-none rounded-2xl border-2 border-purple-400/40 shadow-[inset_0_0_40px_rgba(168,85,247,0.15)]" />
          )}
        </div>

        {/* Info text */}
        <p className="text-white/40 text-sm mb-6 leading-relaxed">
          {phase === "stopped"
            ? "🏆 Prize has been automatically transferred to the winner's wallet via smart contract"
            : "Smart contract is selecting a verifiably random winner..."}
        </p>

        {/* Buttons — only show after winner is revealed */}
        {phase === "stopped" && (
          <div className="flex gap-3">
            <button
              onClick={openExplorer}
              className="flex-1 flex items-center justify-center gap-2 bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 py-3 rounded-xl text-sm font-semibold transition"
            >
              🔍 View on Explorer
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white py-3 rounded-xl text-sm font-bold transition shadow-lg shadow-purple-500/25 hover:scale-105"
            >
              Continue →
            </button>
          </div>
        )}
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