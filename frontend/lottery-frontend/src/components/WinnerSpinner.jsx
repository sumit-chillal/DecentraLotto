import { useState, useEffect } from "react";

export default function WinnerSpinner({ players, winner, onDone, shortAddr }) {
  const [displayAddr, setDisplayAddr] = useState("");
  const [phase, setPhase] = useState("spinning"); // spinning | slowing | done

  useEffect(() => {
    const pool = players.length > 0 ? players : [
      "0xA12...98F","0xB45...21C","0xC89...77D","0xD22...11A","0xE56...44B",
    ];

    // Fast spin
    let interval = setInterval(() => {
      setDisplayAddr(pool[Math.floor(Math.random() * pool.length)]);
    }, 80);

    // Slow down after 1.8s
    const t1 = setTimeout(() => {
      clearInterval(interval);
      setPhase("slowing");
      interval = setInterval(() => {
        setDisplayAddr(pool[Math.floor(Math.random() * pool.length)]);
      }, 280);

      // Stop at winner after 1s more
      const t2 = setTimeout(() => {
        clearInterval(interval);
        setPhase("done");
        setDisplayAddr(shortAddr(winner) || "0x39f...2266");
        setTimeout(() => onDone && onDone(), 1200);
      }, 1000);

      return () => clearTimeout(t2);
    }, 1800);

    return () => { clearInterval(interval); clearTimeout(t1); };
  }, [winner]);

  const DUMMY = ["0xA12...98F","0xB45...21C","0xD22...11A","0xE56...44B"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md">
      {/* Confetti when done */}
      {phase === "done" && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {Array.from({ length: 50 }).map((_, i) => (
            <div key={i} className="absolute rounded-sm" style={{
              left: `${Math.random() * 100}%`,
              top: "-10px",
              width: 6 + Math.random() * 8,
              height: 4 + Math.random() * 5,
              backgroundColor: ["#a855f7","#ec4899","#f59e0b","#10b981","#3b82f6","#fbbf24"][Math.floor(Math.random() * 6)],
              animation: `confettiFall ${2.5 + Math.random() * 2}s ${Math.random() * 1.5}s linear forwards`,
              transform: `rotate(${Math.random() * 360}deg)`,
            }} />
          ))}
        </div>
      )}

      <div className="relative bg-[#0f1220] border border-amber-500/30 rounded-3xl p-8 max-w-sm w-full mx-4 text-center shadow-2xl">
        {/* Glow */}
        {phase === "done" && (
          <div className="absolute inset-0 rounded-3xl shadow-[inset_0_0_60px_rgba(245,158,11,0.12)]" />
        )}

        {/* Icon */}
        <div className={`text-5xl mb-3 ${phase !== "done" ? "animate-bounce" : "scale-125 transition-transform duration-500"}`}>
          🎰
        </div>

        <h2 className="text-xl font-black mb-5 text-white">
          {phase === "done" ? "🎉 Winner Selected!" : "Drawing Winner..."}
        </h2>

        {/* Slot machine */}
        <div className="bg-black/50 border border-purple-500/30 rounded-2xl p-5 mb-5 relative overflow-hidden">
          {/* Fade overlays */}
          <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/60 to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/60 to-transparent z-10 pointer-events-none" />

          {/* Faded rows above */}
          <div className="space-y-1 mb-3 opacity-20">
            {DUMMY.slice(0, 2).map((a, i) => (
              <div key={i} className="text-xs font-mono text-white py-1">{a}</div>
            ))}
          </div>

          {/* Center selection slot */}
          <div className={`relative z-20 text-lg font-black font-mono py-4 px-3 rounded-xl border transition-all duration-500 ${
            phase === "done"
              ? "border-amber-400/60 bg-amber-500/15 scale-110 shadow-lg shadow-amber-500/30"
              : "border-white/10 bg-white/5"
          }`}>
            {phase === "done" ? (
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-300">
                {displayAddr}
              </span>
            ) : (
              <span className={`text-white ${phase === "spinning" ? "blur-[1px]" : ""}`}>
                {displayAddr}
              </span>
            )}
          </div>

          {/* Faded rows below */}
          <div className="space-y-1 mt-3 opacity-20">
            {DUMMY.slice(2, 4).map((a, i) => (
              <div key={i} className="text-xs font-mono text-white py-1">{a}</div>
            ))}
          </div>

          {/* Winner border glow */}
          {phase === "done" && (
            <div className="absolute inset-0 rounded-2xl border-2 border-amber-400/40 pointer-events-none" />
          )}
        </div>

        {phase === "done" && (
          <div className="space-y-2">
            <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
              <div className="text-[10px] text-amber-400/60 mb-1 uppercase tracking-wider">Winner Address</div>
              <div className="font-mono font-black text-amber-300">{shortAddr(winner)}</div>
            </div>
            <div className="text-xs text-white/35">
              ✅ Prize transferred automatically by smart contract
            </div>
          </div>
        )}

        {phase !== "done" && (
          <div className="flex justify-center gap-1.5">
            {[0,1,2].map(i => (
              <div key={i} className="w-2 h-2 rounded-full bg-purple-400 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        )}
      </div>

      <style>{`
        @keyframes confettiFall {
          0%   { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}