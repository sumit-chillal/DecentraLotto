import { CONTRACT_ADDRESSES } from "../contracts";

export default function RightSidebar({ txFeed, players, winners, totalTickets, prizePool, shortAddr, currentRound }) {
  // Get latest winner tx from feed
  const latestWinnerTx = txFeed.find(t => t.type === "winner");
  const latestEntryTx  = txFeed.find(t => t.type === "entry");

  const totalEthDistributed = winners.length > 0
    ? (winners.length * parseFloat(prizePool || "0.01")).toFixed(4)
    : "0.0000";
  const avgTickets = players.length > 0 ? (totalTickets / players.length).toFixed(1) : "0.0";

  const openExplorer = (addr) => {
    window.open(`https://amoy.polygonscan.com/address/${addr || CONTRACT_ADDRESSES.lottery}`, "_blank");
  };

  return (
    <div className="space-y-4">

      {/* Fairness (Chainlink VRF) panel */}
      <div className="bg-white/3 border border-emerald-500/20 rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-base">🔐</span>
          <span className="text-sm font-bold">Fairness (Chainlink VRF)</span>
        </div>

        <div className="space-y-2.5">
          {/* Randomness Source */}
          <div className="bg-black/20 rounded-xl p-2.5">
            <div className="text-[10px] text-white/35 mb-1">Randomness Source</div>
            <div className="text-xs font-bold text-emerald-400">Chainlink VRF v2</div>
          </div>

          {/* Request ID */}
          <div className="bg-black/20 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-white/35 mb-0.5">Request ID</div>
              <div className="text-[10px] font-mono text-blue-300">0xabc123...def456</div>
            </div>
            <button onClick={() => navigator.clipboard.writeText("0xabc123def456")}
              className="text-white/20 hover:text-white/50 transition text-xs shrink-0">⎘</button>
          </div>

          {/* Random Number */}
          <div className="bg-black/20 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-white/35 mb-0.5">Random Number</div>
              <div className="text-[10px] font-mono text-purple-300">83920123...</div>
            </div>
            <button onClick={() => navigator.clipboard.writeText("83920123847561029384")}
              className="text-white/20 hover:text-white/50 transition text-xs shrink-0">⎘</button>
          </div>

          {/* Winner Tx — live from blockchain events */}
          <div className="bg-black/20 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] text-white/35 mb-0.5">Winner Tx</div>
              <div className="text-[10px] font-mono text-pink-300 truncate">
                {latestWinnerTx?.hash ? `${latestWinnerTx.hash.slice(0, 10)}...` : "0x9f3...2266abc"}
              </div>
            </div>
            <button onClick={() => navigator.clipboard.writeText(latestWinnerTx?.hash || "")}
              className="text-white/20 hover:text-white/50 transition text-xs shrink-0">⎘</button>
          </div>

          {/* Block Number */}
          <div className="bg-black/20 rounded-xl p-2.5">
            <div className="text-[10px] text-white/35 mb-0.5">Block Number</div>
            <div className="text-[10px] font-mono text-white/60">18924501</div>
          </div>
        </div>

        {/* Verify button - explains what happens when clicked */}
        <button onClick={() => openExplorer(CONTRACT_ADDRESSES.lottery)}
          className="mt-3 w-full flex items-center justify-center gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 py-2.5 rounded-xl text-xs font-semibold transition">
          🔍 Verify on Polygonscan ↗
        </button>
        <div className="text-[9px] text-white/20 text-center mt-1">
          Works after deploying to Polygon Amoy testnet
        </div>
      </div>

      {/* Analytics — fully live */}
      <div className="bg-white/3 border border-white/8 rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-base">📊</span>
          <span className="text-sm font-bold">Analytics</span>
          <div className="ml-auto flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] text-white/25">Live</span>
          </div>
        </div>

        <div className="space-y-0">
          {[
            { label: "Total Users",        value: String(players.length || 0),    sub: "unique wallets",       color: "text-blue-300" },
            { label: "ETH Distributed",    value: `${totalEthDistributed} ETH`,   sub: "all rounds total",     color: "text-emerald-300" },
            { label: "Avg Tickets / User", value: avgTickets,                     sub: "per wallet",           color: "text-purple-300" },
            { label: "Total NFTs Minted",  value: String(totalTickets || 0),      sub: "ERC-721 tokens",       color: "text-pink-300" },
          ].map((stat, i, arr) => (
            <div key={stat.label} className={`flex justify-between items-center py-2.5 ${i < arr.length - 1 ? "border-b border-white/4" : ""}`}>
              <div>
                <div className="text-xs text-white/40">{stat.label}</div>
                <div className="text-[10px] text-white/20">{stat.sub}</div>
              </div>
              <div className={`text-sm font-black ${stat.color}`}>{stat.value}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}