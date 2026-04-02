export default function WinnersTab({ winners, shortAddr }) {
  if (winners.length === 0) return (
    <div className="text-center py-20 text-white/30">
      <div className="text-5xl mb-4">🏆</div>
      <div className="text-lg font-semibold mb-2">No winners yet</div>
      <div className="text-sm">The first draw hasn't happened. Enter the lottery!</div>
    </div>
  );

  return (
    <div>
      <div className="mb-4">
        <h3 className="font-bold text-lg">Hall of Winners</h3>
        <p className="text-xs text-white/40">All winners are permanently recorded on-chain</p>
      </div>
      <div className="space-y-3">
        {winners.map((w, i) => (
          <div key={i} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
            i === 0 ? "bg-amber-500/8 border-amber-500/20" : "bg-white/3 border-white/6 hover:border-white/12"
          }`}>
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl ${i === 0 ? "bg-amber-500/20" : "bg-white/5"}`}>
                {i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉"}
              </div>
              <div>
                <div className="font-mono text-sm text-white font-bold">{w}</div>
                <div className="text-xs text-white/35 mt-0.5">Round #{i + 1} · Winner</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {i === 0 && <span className="text-xs bg-amber-500/15 border border-amber-500/25 text-amber-400 px-2 py-1 rounded-full font-semibold">LATEST</span>}
              <button className="text-xs text-white/25 hover:text-white/55 transition">🔗</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}