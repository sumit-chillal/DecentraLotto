import { useState } from "react";
import NotificationDropdown from "./NotificationDropdown";

const STATE_STYLE = {
  OPEN:        "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  WAITING:     "bg-gray-500/15   text-gray-400    border-gray-500/30",
  CALCULATING: "bg-yellow-500/15 text-yellow-400  border-yellow-500/30",
  CLOSED:      "bg-red-500/15    text-red-400     border-red-500/30",
};

export default function Navbar({
  account, onConnect, onDisconnect, network, setNetwork,
  shortAddr, activeTab, setActiveTab,
  unreadCount, notifications, onMarkAllRead,
  isAdmin, myBalance,
  lotteryState, currentRound,
}) {
  const [showWalletMenu,    setShowWalletMenu]    = useState(false);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  const networks = ["Hardhat Local", "Polygon Amoy", "Ethereum"];

  const playerLinks = [
    { id: "play",       label: "Play" },
    { id: "tickets",    label: "Tickets" },
    { id: "winners",    label: "Winners" },
    { id: "fairness",   label: "Fairness" },
    { id: "governance", label: "Governance" },
  ];
  const adminLinks = [
    { id: "overview", label: "📊 Overview" },
    { id: "players",  label: "👥 Players" },
    { id: "terminal", label: "💻 RPC Terminal" },
    { id: "txlog",    label: "📋 TX Log" },
    { id: "rounds",   label: "🏆 Rounds" },
  ];

  const handlePlayerNav = (id) => {
    setActiveTab(id);
    setTimeout(() => {
      document.getElementById("main-tabs-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const handleBellClick = () => {
    const next = !showNotifDropdown;
    setShowNotifDropdown(next);
    if (next && unreadCount > 0) onMarkAllRead();
  };

  const handleSwitch = () => {
    setShowWalletMenu(false);
    if (window.ethereum) {
      window.ethereum
        .request({ method: "wallet_requestPermissions", params: [{ eth_accounts: {} }] })
        .then(() => onConnect())
        .catch(() => onConnect());
    }
  };

  return (
    <nav className="sticky top-0 z-40 border-b border-white/5 bg-[#080b14]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">

        {/* Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shadow-lg ${
            isAdmin ? "bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/25"
                    : "bg-gradient-to-br from-purple-500 to-pink-500 shadow-purple-500/25"
          }`}>
            {isAdmin ? "⚙️" : "🎰"}
          </div>
          <div>
            <div className="flex items-center gap-2 leading-none">
              <div className="font-black text-lg tracking-tight">
                <span className="text-white">Decentra</span>
                <span className={`text-transparent bg-clip-text bg-gradient-to-r ${
                  isAdmin ? "from-amber-400 to-orange-400" : "from-purple-400 to-pink-400"
                }`}>Lotto</span>
              </div>
              {isAdmin && (
                <span className="text-[10px] bg-amber-500/20 border border-amber-500/30 text-amber-300 px-2 py-0.5 rounded-full font-bold">
                  ADMIN
                </span>
              )}
            </div>
            <div className="text-[10px] text-white/30 tracking-widest">
              {isAdmin ? "ADMINISTRATOR DASHBOARD" : "BLOCKCHAIN POWERED · PROVABLY FAIR"}
            </div>
          </div>
        </div>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-1 flex-1 justify-center">
          {(isAdmin ? adminLinks : playerLinks).map(item => (
            <button key={item.id}
              onClick={() => isAdmin ? setActiveTab(item.id) : handlePlayerNav(item.id)}
              className={`px-3 py-1.5 text-xs rounded-lg transition-all font-medium ${
                activeTab === item.id
                  ? isAdmin
                    ? "bg-amber-500/20 border border-amber-500/30 text-amber-300"
                    : "text-white bg-white/10 border border-white/15"
                  : "text-white/40 hover:text-white/70 hover:bg-white/5"
              }`}>
              {item.label}
            </button>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 shrink-0">

          {/* Live state badge — visible to both roles */}
          {account && lotteryState && (
            <div className={`hidden sm:flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${STATE_STYLE[lotteryState] || STATE_STYLE.WAITING}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${lotteryState === "OPEN" ? "bg-emerald-400 animate-pulse" : "bg-current"}`} />
              {lotteryState} · R#{currentRound}
            </div>
          )}

          {/* Network */}
          <div className="relative">
            <select value={network} onChange={e => setNetwork(e.target.value)}
              className="appearance-none bg-white/5 border border-white/10 text-white/60 text-xs rounded-xl px-3 py-2 pr-7 outline-none hover:bg-white/8 transition cursor-pointer">
              {networks.map(n => <option key={n} value={n} className="bg-[#0f1220]">{n}</option>)}
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-white/40 text-[10px]">▾</div>
          </div>

          {/* Bell — inline dropdown */}
          <div className="relative">
            <button onClick={handleBellClick}
              className="relative w-9 h-9 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 flex items-center justify-center transition">
              <span className="text-base">🔔</span>
              {unreadCount > 0 && (
                <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-[10px] font-black text-white shadow-lg border border-[#080b14]">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </div>
              )}
            </button>

            {showNotifDropdown && (
              <NotificationDropdown
                account={account}
                notifications={notifications}
                onClose={() => setShowNotifDropdown(false)}
                onMarkAllRead={onMarkAllRead}
                shortAddr={shortAddr}
              />
            )}
          </div>

          {/* Wallet */}
          {account ? (
            <div className="relative">
              <button onClick={() => setShowWalletMenu(!showWalletMenu)}
                className={`flex items-center gap-2 border rounded-xl px-3 py-2 transition group ${
                  isAdmin ? "bg-amber-500/10 border-amber-500/20 hover:border-amber-500/40"
                          : "bg-white/5 border-white/10 hover:border-white/20"
                }`}>
                <div className={`w-2 h-2 rounded-full animate-pulse ${isAdmin ? "bg-amber-400" : "bg-emerald-400"}`} />
                <div className="text-left">
                  <div className={`text-xs font-mono ${isAdmin ? "text-amber-300 font-bold" : "text-white/70"}`}>
                    {shortAddr(account)}
                  </div>
                  {!isAdmin && myBalance && (
                    <div className="text-[10px] text-emerald-400 font-bold leading-none">{myBalance} ETH</div>
                  )}
                </div>
                <span className="text-white/30 text-xs">▾</span>
              </button>

              {showWalletMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowWalletMenu(false)} />
                  <div className="absolute right-0 top-full mt-2 w-56 bg-[#0f1220] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/5">
                      <div className="text-[10px] text-white/35 uppercase tracking-wider mb-1">
                        {isAdmin ? "Admin Account" : "Connected Account"}
                      </div>
                      <div className="font-mono text-xs text-white/60">{account?.slice(0, 14)}...</div>
                      {myBalance && <div className="text-xs text-emerald-400 font-bold mt-1">{myBalance} ETH</div>}
                    </div>
                    <button onClick={() => { navigator.clipboard.writeText(account); setShowWalletMenu(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-white/55 hover:text-white hover:bg-white/5 transition">
                      📋 Copy Address
                    </button>
                    <button onClick={handleSwitch}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-white/55 hover:text-white hover:bg-white/5 transition">
                      🔄 Switch Account
                    </button>
                    <button onClick={() => window.open(`https://amoy.polygonscan.com/address/${account}`, "_blank")}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-white/55 hover:text-white hover:bg-white/5 transition">
                      🔍 View on Explorer
                    </button>
                    <div className="border-t border-white/5" />
                    <button onClick={() => { onDisconnect(); setShowWalletMenu(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/5 transition">
                      🔌 Disconnect
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button onClick={onConnect}
              className={`text-white text-sm font-bold px-5 py-2 rounded-xl transition shadow-lg hover:scale-105 ${
                isAdmin ? "bg-gradient-to-r from-amber-600 to-orange-600 shadow-amber-500/25"
                        : "bg-gradient-to-r from-purple-600 to-pink-600 shadow-purple-500/25"
              }`}>
              ⬡ Connect Wallet
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}