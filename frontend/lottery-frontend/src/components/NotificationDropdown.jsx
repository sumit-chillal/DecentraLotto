import { useEffect, useRef } from "react";

export default function NotificationDropdown({ account, notifications, onClose, onMarkAllRead, shortAddr }) {
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const isWin = (n) =>
    n.type === "draw_result" && n.winner?.toLowerCase() === account?.toLowerCase();

  const isLoss = (n) =>
    n.type === "draw_result" &&
    !isWin(n) &&
    n.participants?.map(p => p.toLowerCase()).includes(account?.toLowerCase());

  const getIcon = (n) => {
    if (n.type === "draw_result")  return isWin(n) ? "🏆" : "😔";
    if (n.type === "game_started") return "🎰";
    if (n.type === "system")       return "📢";
    return "🔔";
  };

  const getTitle = (n) => {
    if (n.type === "draw_result") {
      if (isWin(n))  return "You won the lottery! 🎉";
      if (isLoss(n)) return "You were not selected this time";
      return `Round #${n.round} — Draw Complete`;
    }
    if (n.type === "game_started") return `Round #${n.round} started`;
    if (n.type === "system")       return n.message || "System update";
    return n.title || "Notification";
  };

  const getSub = (n) => {
    if (n.type === "draw_result") {
      if (isWin(n))
        return `Prize: ${n.prize} ETH · Ticket #${n.ticketId} · Auto-transferred ✅`;
      if (isLoss(n))
        return `Winner: ${shortAddr(n.winner)} · Prize: ${n.prize} ETH · Try next round!`;
      return `Winner: ${shortAddr(n.winner)} · Prize: ${n.prize} ETH`;
    }
    if (n.type === "game_started") return "Enter now to participate in this round!";
    return "";
  };

  const getBg = (n) => {
    if (isWin(n))               return "bg-amber-500/8 border-l-2 border-amber-500/50";
    if (isLoss(n))              return "bg-red-500/5 border-l-2 border-red-500/30";
    if (n.type === "game_started") return "bg-emerald-500/5 border-l-2 border-emerald-500/30";
    return "";
  };

  const getTitleColor = (n) => {
    if (isWin(n))               return "text-amber-300";
    if (isLoss(n))              return "text-red-300";
    if (n.type === "game_started") return "text-emerald-300";
    return "text-white/80";
  };

  return (
    <div
      ref={ref}
      className="absolute right-0 top-full mt-2 w-80 bg-[#0c0f1a] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden"
      style={{ animation: "dropIn 0.18s ease-out" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 bg-white/2">
        <div className="flex items-center gap-2">
          <span className="text-base">🔔</span>
          <span className="font-bold text-sm">Notifications</span>
          {notifications.filter(n => !n.read).length > 0 && (
            <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.5 rounded-full font-bold">
              {notifications.filter(n => !n.read).length} new
            </span>
          )}
        </div>
        {notifications.some(n => !n.read) && (
          <button onClick={onMarkAllRead} className="text-[10px] text-white/35 hover:text-white/60 transition">
            Mark all read
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-96 overflow-y-auto divide-y divide-white/5">
        {notifications.length === 0 ? (
          <div className="text-center py-12 text-white/25 text-sm">
            <div className="text-3xl mb-2">🔕</div>
            <div>No notifications yet</div>
            <div className="text-xs mt-1 text-white/15">Draw results, round updates will appear here</div>
          </div>
        ) : (
          notifications.slice(0, 15).map(n => (
            <div key={n.id} className={`flex gap-3 px-4 py-3 hover:bg-white/3 transition ${getBg(n)} ${!n.read ? "bg-white/2" : ""}`}>
              <div className="relative shrink-0 mt-0.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm ${
                  isWin(n)               ? "bg-amber-500/20" :
                  isLoss(n)              ? "bg-red-500/15"   :
                  n.type === "game_started" ? "bg-emerald-500/15" :
                  "bg-white/8"
                }`}>
                  {getIcon(n)}
                </div>
                {!n.read && (
                  <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-purple-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`text-xs font-semibold leading-tight ${getTitleColor(n)}`}>
                  {getTitle(n)}
                </div>
                {getSub(n) && (
                  <div className="text-[10px] text-white/40 mt-0.5 leading-relaxed">{getSub(n)}</div>
                )}
                <div className="text-[9px] text-white/20 mt-1">{n.time}</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="px-4 py-2 border-t border-white/5 flex items-center justify-between">
          <span className="text-[10px] text-white/20">
            {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
          </span>
          <button onClick={() => { notifications.length > 0 && localStorage.removeItem("decentralotto_notifications"); onClose(); window.location.reload(); }}
            className="text-[10px] text-white/20 hover:text-red-400/60 transition">
            Clear all
          </button>
        </div>
      )}

      <style>{`
        @keyframes dropIn {
          from { transform: translateY(-8px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </div>
  );
}