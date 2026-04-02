export default function StatsCards({ currentRound, prizePool, players, lotteryState, totalTickets }) {
  const stats = [
    {
      label: "Round",
      value: `#${currentRound}`,
      sub: "Current Round",
      icon: "🎯",
      color: "from-purple-500/20 to-purple-500/5",
      border: "border-purple-500/20",
      valueColor: "text-purple-300",
    },
    {
      label: "Prize Pool",
      value: `${prizePool} ETH`,
      sub: `+${(parseFloat(prizePool) * 0.05).toFixed(4)} ETH (fees)`,
      icon: "💎",
      color: "from-emerald-500/20 to-emerald-500/5",
      border: "border-emerald-500/20",
      valueColor: "text-emerald-300",
    },
    {
      label: "Total Players",
      value: players.length,
      sub: `${players.length} this round`,
      icon: "👥",
      color: "from-blue-500/20 to-blue-500/5",
      border: "border-blue-500/20",
      valueColor: "text-blue-300",
    },
    {
      label: "Status",
      value: lotteryState,
      sub: lotteryState === "OPEN" ? "Entries are being accepted" : "Round closed",
      icon: lotteryState === "OPEN" ? "🟢" : "🔴",
      color: lotteryState === "OPEN" ? "from-emerald-500/20 to-emerald-500/5" : "from-red-500/20 to-red-500/5",
      border: lotteryState === "OPEN" ? "border-emerald-500/20" : "border-red-500/20",
      valueColor: lotteryState === "OPEN" ? "text-emerald-400" : "text-red-400",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 pb-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`relative rounded-2xl border ${stat.border} bg-gradient-to-br ${stat.color} backdrop-blur p-5 overflow-hidden group hover:scale-[1.02] transition-all duration-200`}
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-2xl">{stat.icon}</span>
              <span className="text-xs text-white/30 uppercase tracking-wider font-semibold">{stat.label}</span>
            </div>
            <div className={`text-2xl font-black ${stat.valueColor} mb-1`}>{stat.value}</div>
            <div className="text-xs text-white/35">{stat.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}