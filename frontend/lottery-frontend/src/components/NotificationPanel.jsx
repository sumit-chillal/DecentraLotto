import { useState, useEffect } from "react";

/**
 * NotificationPanel
 * 
 * How it works:
 * - When admin picks a winner, App.jsx saves the draw result to localStorage
 * - When any player connects and opens this panel, it checks:
 *   1. Is their address the winner? → Show "You Won!"
 *   2. Were they in that round? → Show "Better Luck Next Time"
 *   3. Neither? → Show general draw result
 * - Notifications persist across sessions via localStorage
 */
export default function NotificationPanel({ account, notifications, onClose, onMarkAllRead, shortAddr }) {
  const [tab, setTab] = useState("all"); // all | wins | draws

  const myNotifs = notifications.filter(n => {
    if (tab === "wins")  return n.type === "winner" && n.winner?.toLowerCase() === account?.toLowerCase();
    if (tab === "draws") return n.type === "draw";
    return true;
  });

  const unread = notifications.filter(n => !n.read).length;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="fixed top-0 right-0 h-full w-96 z-50 bg-[#0c0f1a] border-l border-white/8 shadow-2xl flex flex-col"
        style={{ animation: "slideIn 0.25s ease-out" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
          <div className="flex items-center gap-3">
            <span className="text-xl">🔔</span>
            <div>
              <div className="font-bold text-base">Notifications</div>
              {unread > 0 && <div className="text-xs text-purple-400">{unread} unread</div>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {unread > 0 && (
              <button onClick={onMarkAllRead}
                className="text-xs text-white/40 hover:text-white/70 transition">
                Mark all read
              </button>
            )}
            <button onClick={onClose}
              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition">
              ✕
            </button>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 px-4 pt-3 pb-2">
          {[["all", "All"], ["wins", "My Wins"], ["draws", "Draws"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition ${
                tab === id ? "bg-purple-500/20 border border-purple-500/30 text-purple-300" : "text-white/35 hover:text-white/60 hover:bg-white/5"
              }`}>
              {label}
            </button>
          ))}
        </div>

        {/* Notification list */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3 mt-1">
          {myNotifs.length === 0 ? (
            <div className="text-center py-20 text-white/25">
              <div className="text-4xl mb-3">🔕</div>
              <div className="text-sm">No notifications yet</div>
              <div className="text-xs mt-1">Draw results will appear here</div>
            </div>
          ) : (
            myNotifs.map(n => (
              <NotifCard key={n.id} notif={n} account={account} shortAddr={shortAddr} />
            ))
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
      `}</style>
    </>
  );
}

function NotifCard({ notif, account, shortAddr }) {
  const isMyWin  = notif.type === "draw_result" && notif.winner?.toLowerCase() === account?.toLowerCase();
  const isMyLoss = notif.type === "draw_result" && notif.participants?.map(p => p.toLowerCase()).includes(account?.toLowerCase()) && !isMyWin;
  const isGeneral = notif.type === "draw_result" && !isMyWin && !isMyLoss;
  const isSystem  = notif.type === "system";
  const isGame    = notif.type === "game_started";

  return (
    <div className={`relative rounded-2xl p-4 border transition-all ${
      isMyWin  ? "bg-gradient-to-br from-amber-500/15 to-orange-500/10 border-amber-500/30" :
      isMyLoss ? "bg-red-500/5 border-red-500/20" :
      isGame   ? "bg-emerald-500/8 border-emerald-500/20" :
      "bg-white/3 border-white/8"
    }`}>
      {/* Unread dot */}
      {!notif.read && (
        <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-purple-400" />
      )}

      {/* Icon + Title row */}
      <div className="flex items-start gap-3 mb-2">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${
          isMyWin  ? "bg-amber-500/20" :
          isMyLoss ? "bg-red-500/15" :
          isGame   ? "bg-emerald-500/15" :
          "bg-white/8"
        }`}>
          {isMyWin ? "🏆" : isMyLoss ? "😔" : isGame ? "🎰" : isSystem ? "⚙️" : "🎲"}
        </div>
        <div className="flex-1 min-w-0">
          <div className={`font-bold text-sm ${isMyWin ? "text-amber-300" : isMyLoss ? "text-red-300" : "text-white"}`}>
            {isMyWin  ? "🎉 You Won the Jackpot!" :
             isMyLoss ? "Better Luck Next Time!" :
             isGame   ? "Lottery Round Started!" :
             isSystem ? "System Update" :
             notif.title || "Draw Result"}
          </div>
          <div className="text-[10px] text-white/30 mt-0.5">{notif.time}</div>
        </div>
      </div>

      {/* Win details */}
      {isMyWin && (
        <div className="space-y-2">
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
            <div className="text-[10px] text-amber-400/60 mb-1 uppercase tracking-wider">Prize Won</div>
            <div className="text-2xl font-black text-amber-300">{notif.prize} ETH</div>
            <div className="text-xs text-white/30 mt-0.5">≈ ${(parseFloat(notif.prize || 0) * 2480).toFixed(2)} USD</div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-black/20 rounded-xl p-2.5">
              <div className="text-white/30 mb-0.5">Round</div>
              <div className="font-bold text-white">#{notif.round}</div>
            </div>
            <div className="bg-black/20 rounded-xl p-2.5">
              <div className="text-white/30 mb-0.5">Your Ticket</div>
              <div className="font-bold text-purple-300">#{notif.ticketId}</div>
            </div>
          </div>
          {notif.txHash && (
            <div className="bg-black/20 rounded-xl p-2.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] text-white/30 mb-0.5">Transaction</div>
                <div className="text-[11px] font-mono text-white/50">{notif.txHash.slice(0, 18)}...</div>
              </div>
              <button onClick={() => navigator.clipboard.writeText(notif.txHash)}
                className="text-white/25 hover:text-white/55 text-xs ml-2 transition">⎘</button>
            </div>
          )}
          <div className="text-[10px] text-white/25 text-center pt-1">
            ✅ Prize automatically transferred to your wallet by smart contract
          </div>
        </div>
      )}

      {/* Loss details */}
      {isMyLoss && (
        <div className="space-y-2">
          <div className="text-sm text-white/50 leading-relaxed">
            You participated in Round #{notif.round} but{" "}
            <span className="text-purple-300 font-semibold">{shortAddr(notif.winner)}</span>{" "}
            was selected as the winner.
          </div>
          <div className="bg-black/20 rounded-xl p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-white/35">Round</span>
              <span className="text-white/60 font-semibold">#{notif.round}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/35">Winner</span>
              <span className="text-amber-300 font-mono">{shortAddr(notif.winner)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/35">Prize</span>
              <span className="text-white/60">{notif.prize} ETH</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/35">Players</span>
              <span className="text-white/60">{notif.participants?.length || 0}</span>
            </div>
          </div>
          <div className="bg-purple-500/8 border border-purple-500/15 rounded-xl px-3 py-2 text-xs text-purple-300">
            💡 New round #{notif.round + 1} is open — try again!
          </div>
        </div>
      )}

      {/* General draw (not a participant) */}
      {isGeneral && notif.type === "draw_result" && (
        <div className="text-xs text-white/45 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-white/30">Round #{notif.round} completed</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/30">Winner</span>
            <span className="text-amber-300 font-mono">{shortAddr(notif.winner)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/30">Prize</span>
            <span className="text-white/55">{notif.prize} ETH</span>
          </div>
        </div>
      )}

      {/* Game started */}
      {isGame && (
        <div className="text-xs text-white/50">
          Round #{notif.round} is now open. Buy your NFT ticket to participate!
        </div>
      )}

      {/* System */}
      {isSystem && (
        <div className="text-xs text-white/45">{notif.message}</div>
      )}
    </div>
  );
}