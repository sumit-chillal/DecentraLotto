import { useState } from "react";

const ADMIN_ADDR = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";

const RPC_COLOR = {
  rpc:    "text-cyan-400",
  tx:     "text-amber-300",
  wallet: "text-emerald-400",
  system: "text-white/50",
};

export default function AdminDashboard({
  account, lotteryState, currentRound, prizePool, ticketPrice,
  players, winners, totalTickets, myBalance, loading, network, setNetwork,
  activities, txFeed, rpcFeed, shortAddr,
  onStartGame, onPickWinner, onRollover, onConnect, onDisconnect,
}) {
  const [showWalletMenu, setShowWalletMenu] = useState(false);
  const [activeSection, setActiveSection]   = useState("overview");
  const [rpcFilter, setRpcFilter]           = useState("all");

  const filteredRpc = rpcFilter === "all" ? rpcFeed : rpcFeed.filter(r => r.type === rpcFilter);

  const stateStyle = {
    WAITING:     "bg-gray-500/15 border-gray-500/30 text-gray-300",
    OPEN:        "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
    CALCULATING: "bg-yellow-500/15 border-yellow-500/30 text-yellow-300",
    CLOSED:      "bg-red-500/15 border-red-500/30 text-red-300",
  };

  return (
    <div className="min-h-screen">
      {/* Admin Navbar */}
      <nav className="sticky top-0 z-40 border-b border-amber-500/20 bg-[#080b14]/95 backdrop-blur-xl">
        <div className="max-w-full px-6 h-14 flex items-center justify-between gap-4">
          {/* Logo + Admin badge */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center text-sm shadow-lg shadow-amber-500/25">⚙️</div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base tracking-tight">
                  <span className="text-white">Decentra</span>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400">Lotto</span>
                </span>
                <span className="text-[10px] bg-amber-500/20 border border-amber-500/30 text-amber-300 px-2 py-0.5 rounded-full font-bold">ADMIN</span>
              </div>
              <div className="text-[9px] text-white/30 tracking-wider">ADMINISTRATOR DASHBOARD</div>
            </div>
          </div>

          {/* Section tabs */}
          <div className="hidden md:flex items-center gap-1">
            {[
              { id: "overview",  label: "📊 Overview" },
              { id: "players",   label: "👥 Players" },
              { id: "terminal",  label: "💻 RPC Terminal" },
              { id: "txlog",     label: "📋 TX Log" },
              { id: "rounds",    label: "🏆 Rounds" },
            ].map(s => (
              <button key={s.id} onClick={() => setActiveSection(s.id)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-all font-medium ${
                  activeSection === s.id ? "bg-amber-500/20 border border-amber-500/30 text-amber-300" : "text-white/40 hover:text-white/70 hover:bg-white/5"
                }`}>
                {s.label}
              </button>
            ))}
          </div>

          {/* Right: Network + Wallet */}
          <div className="flex items-center gap-3">
            <select value={network} onChange={e => setNetwork(e.target.value)}
              className="appearance-none bg-white/5 border border-white/10 text-white/60 text-xs rounded-lg px-2.5 py-1.5 pr-6 outline-none">
              {["Hardhat Local", "Polygon Amoy"].map(n => <option key={n} className="bg-[#0f1220]">{n}</option>)}
            </select>

            {account ? (
              <div className="relative">
                <button onClick={() => setShowWalletMenu(!showWalletMenu)}
                  className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-1.5 hover:border-amber-500/40 transition">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs text-amber-300 font-mono font-bold">{shortAddr(account)}</span>
                  <span className="text-amber-400/50 text-xs">▾</span>
                </button>
                {showWalletMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowWalletMenu(false)} />
                    <div className="absolute right-0 top-full mt-1.5 w-52 bg-[#0f1220] border border-amber-500/20 rounded-xl shadow-2xl z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-white/5">
                        <div className="text-[10px] text-amber-400/60 font-bold uppercase tracking-wider mb-1">Admin Account</div>
                        <div className="font-mono text-[11px] text-white/60">{account?.slice(0,14)}...</div>
                        <div className="text-[10px] text-white/30 mt-0.5">Balance: {myBalance} ETH</div>
                      </div>
                      <button onClick={() => { navigator.clipboard.writeText(account); setShowWalletMenu(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-white/55 hover:text-white hover:bg-white/5 transition">📋 Copy Address</button>
                      <div className="border-t border-white/5" />
                      <button onClick={() => { onDisconnect(); setShowWalletMenu(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-red-400 hover:bg-red-500/5 transition">🔌 Disconnect</button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button onClick={onConnect}
                className="bg-gradient-to-r from-amber-600 to-orange-600 hover:opacity-90 text-white text-xs font-bold px-4 py-1.5 rounded-lg transition">
                Connect Admin Wallet
              </button>
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-full px-6 py-5">
        {/* ── OVERVIEW ───────────────────────────────────────────── */}
        {activeSection === "overview" && (
          <div>
            <div className="mb-5">
              <h1 className="text-xl font-black">Lottery Control Panel</h1>
              <p className="text-xs text-white/35">Manage all lottery operations. Admin wallet cannot participate as a player.</p>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-5 gap-3 mb-6">
              {[
                { label: "Round",        value: `#${currentRound}`, color: "text-purple-300", icon: "🎯" },
                { label: "Prize Pool",   value: `${prizePool} ETH`, color: "text-emerald-300", icon: "💰" },
                { label: "Players",      value: players.length,     color: "text-blue-300",   icon: "👥" },
                { label: "NFTs Minted",  value: totalTickets,       color: "text-pink-300",   icon: "🎫" },
                { label: "State",        value: lotteryState,       color: lotteryState === "OPEN" ? "text-emerald-400" : lotteryState === "WAITING" ? "text-gray-400" : "text-yellow-400", icon: "🔵" },
              ].map(s => (
                <div key={s.label} className="bg-white/3 border border-white/8 rounded-xl p-3 text-center">
                  <div className="text-lg mb-1">{s.icon}</div>
                  <div className={`text-lg font-black ${s.color}`}>{s.value}</div>
                  <div className="text-[10px] text-white/30 uppercase tracking-wider">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-5">
              {/* Controls */}
              <div className="col-span-1 space-y-4">
                {/* Game control */}
                <div className="bg-white/3 border border-amber-500/20 rounded-2xl p-5">
                  <h3 className="font-bold mb-1 text-amber-300">🎮 Game Controls</h3>
                  <p className="text-[11px] text-white/35 mb-4">Admin starts and manages each round</p>
                  <div className="space-y-2.5">
                    <button onClick={onStartGame} disabled={loading || lotteryState === "OPEN"}
                      className="w-full py-3 rounded-xl font-bold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white">
                      {lotteryState === "OPEN" ? "✅ Game Running" : "▶ Start Game"}
                    </button>
                    <button onClick={onPickWinner} disabled={loading || players.length < 2 || lotteryState !== "OPEN"}
                      className="w-full py-3 rounded-xl font-bold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 text-white">
                      {loading ? "⏳ Drawing..." : "🏆 Pick Winner Now"}
                    </button>
                    <button onClick={onRollover} disabled={loading || players.length >= 2 || lotteryState !== "OPEN"}
                      className="w-full py-3 rounded-xl font-bold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed bg-white/5 border border-white/15 text-white/60 hover:bg-white/10">
                      🔄 Rollover Round
                    </button>
                  </div>
                  <div className="mt-3 p-2.5 bg-amber-500/5 border border-amber-500/15 rounded-xl">
                    <div className="text-[10px] text-amber-400/70 font-semibold mb-1">⚠️ Admin Restriction</div>
                    <div className="text-[10px] text-white/30">This wallet cannot enter the lottery. Admin role is management only.</div>
                  </div>
                </div>

                {/* Recent activity */}
                <div className="bg-white/3 border border-white/8 rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                    <span className="text-xs font-bold">Live Activity</span>
                  </div>
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {activities.slice(0, 8).map(a => (
                      <div key={a.id} className="text-[11px] text-white/55 flex gap-2">
                        <span className="text-white/25 shrink-0">{a.time}</span>
                        <span>{a.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Players panel */}
              <div className="col-span-2 bg-white/3 border border-white/8 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold">👥 Current Players — Round #{currentRound}</h3>
                  <span className="text-xs bg-blue-500/15 border border-blue-500/20 text-blue-300 px-2.5 py-1 rounded-full font-bold">{players.length} players</span>
                </div>

                {players.length === 0 ? (
                  <div className="text-center py-12 text-white/25">
                    <div className="text-4xl mb-3">👥</div>
                    <div className="text-sm">{lotteryState === "WAITING" ? "Start the game for players to enter" : "Waiting for players to join..."}</div>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {players.map((p, i) => (
                      <div key={i} className="flex items-center justify-between bg-black/20 border border-white/5 rounded-xl px-4 py-2.5 hover:border-white/10 transition">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-xs font-black">{i + 1}</div>
                          <span className="font-mono text-sm text-white/70">{p}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] bg-purple-500/15 text-purple-300 border border-purple-500/20 px-2 py-0.5 rounded-full">Player</span>
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {players.length >= 2 && (
                  <div className="mt-4 p-3 bg-emerald-500/8 border border-emerald-500/20 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                    <span>✅</span> Ready to draw — {players.length} players entered. Click "Pick Winner Now" above.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── RPC TERMINAL ───────────────────────────────────────── */}
        {activeSection === "terminal" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-black">💻 RPC Terminal</h2>
                <p className="text-xs text-white/35">Live Ethereum JSON-RPC call feed — identical to Hardhat node console</p>
              </div>
              <div className="flex gap-2">
                {["all", "rpc", "tx", "wallet"].map(f => (
                  <button key={f} onClick={() => setRpcFilter(f)}
                    className={`px-3 py-1.5 text-xs rounded-lg border transition font-medium ${
                      rpcFilter === f ? "bg-purple-500/20 border-purple-500/30 text-purple-300" : "bg-white/3 border-white/10 text-white/40 hover:text-white/60"
                    }`}>
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Terminal window */}
            <div className="bg-[#0a0d0f] border border-white/10 rounded-2xl overflow-hidden">
              {/* Terminal title bar */}
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/8 bg-white/3">
                <div className="w-3 h-3 rounded-full bg-red-500/60" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/60" />
                <span className="ml-2 text-xs text-white/30 font-mono">hardhat node — RPC server: http://127.0.0.1:8545</span>
                <div className="ml-auto flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-white/25">LIVE</span>
                </div>
              </div>

              {/* Terminal content */}
              <div className="p-4 h-[520px] overflow-y-auto font-mono text-xs space-y-0.5">
                {filteredRpc.map(entry => (
                  <div key={entry.id} className="group hover:bg-white/3 rounded px-2 py-1 transition">
                    {/* Method line */}
                    <div className={`font-bold ${RPC_COLOR[entry.type] || "text-white/50"}`}>
                      {entry.method}
                      <span className="text-white/20 font-normal ml-2 text-[10px]">{entry.time}</span>
                    </div>
                    {/* Detail lines — split by \n to show multi-line like Hardhat */}
                    {entry.details && entry.details.split("\n").map((line, i) => (
                      <div key={i} className={`text-white/45 pl-4 ${line.trim().startsWith("Contract call:") ? "text-white/70" : ""} ${line.trim().startsWith("From:") || line.trim().startsWith("To:") ? "text-emerald-400/70" : ""} ${line.trim().startsWith("Winner:") || line.trim().startsWith("Prize:") ? "text-amber-400/80" : ""}`}>
                        {line.startsWith("  ") ? line : `  ${line}`}
                      </div>
                    ))}
                    {/* Result */}
                    {entry.result && (
                      <div className="text-white/25 pl-4 truncate">→ {entry.result}</div>
                    )}
                  </div>
                ))}
                {filteredRpc.length === 0 && (
                  <div className="text-white/20 text-center py-20">No {rpcFilter} events yet. Interact with the contract to see live data.</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── TX LOG ─────────────────────────────────────────────── */}
        {activeSection === "txlog" && (
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-black">📋 Transaction Log</h2>
              <p className="text-xs text-white/35">All contract calls with From/To addresses and hashes</p>
            </div>
            <div className="space-y-3">
              {txFeed.map(tx => (
                <div key={tx.id} className={`border rounded-xl p-4 ${
                  tx.type === "entry"   ? "bg-purple-500/5 border-purple-500/20" :
                  tx.type === "winner"  ? "bg-amber-500/5 border-amber-500/20" :
                  tx.type === "admin"   ? "bg-blue-500/5 border-blue-500/20" :
                  tx.type === "pending" ? "bg-yellow-500/5 border-yellow-500/20" :
                  "bg-white/3 border-white/8"
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold font-mono bg-black/30 px-2 py-0.5 rounded">{tx.method}</span>
                    <span className="text-[10px] text-white/30">{tx.time}</span>
                  </div>
                  <div className="text-xs text-white/60 mb-2">{tx.details}</div>
                  <div className="grid grid-cols-2 gap-2">
                    {tx.from && <div className="bg-black/20 rounded-lg p-2"><div className="text-[9px] text-white/25">From</div><div className="text-[11px] font-mono text-white/55">{shortAddr(tx.from)}</div></div>}
                    {tx.to   && <div className="bg-black/20 rounded-lg p-2"><div className="text-[9px] text-white/25">To</div><div className="text-[11px] font-mono text-white/55">{shortAddr(tx.to)}</div></div>}
                  </div>
                  {tx.hash && <div className="mt-2 bg-black/20 rounded-lg p-2 flex justify-between"><div><div className="text-[9px] text-white/25">Tx Hash</div><div className="text-[11px] font-mono text-white/40">{tx.hash.slice(0, 22)}...</div></div><button onClick={() => navigator.clipboard.writeText(tx.hash)} className="text-white/20 hover:text-white/50 text-xs ml-2">⎘</button></div>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── PLAYERS ────────────────────────────────────────────── */}
        {activeSection === "players" && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black">👥 Players — Round #{currentRound}</h2>
                <p className="text-xs text-white/35">All wallets that have purchased tickets this round</p>
              </div>
              <span className="bg-blue-500/15 border border-blue-500/20 text-blue-300 text-sm font-bold px-4 py-2 rounded-xl">{players.length} / {10} players</span>
            </div>
            {players.length === 0 ? (
              <div className="text-center py-24 text-white/25"><div className="text-5xl mb-4">👥</div><div>{lotteryState === "WAITING" ? "Start the game first" : "No players yet"}</div></div>
            ) : (
              <div className="grid gap-3">
                {players.map((p, i) => (
                  <div key={i} className="flex items-center justify-between bg-white/3 border border-white/8 rounded-xl px-5 py-3 hover:border-white/15 transition">
                    <div className="flex items-center gap-4">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-black">{i + 1}</div>
                      <div>
                        <div className="font-mono text-sm text-white/80 font-bold">{p}</div>
                        <div className="text-[11px] text-white/30 mt-0.5">Entered Round #{currentRound}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs bg-purple-500/15 border border-purple-500/20 text-purple-300 px-2.5 py-1 rounded-full">Active Player</span>
                      <div className="w-2 h-2 rounded-full bg-emerald-400" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── ROUNDS ─────────────────────────────────────────────── */}
        {activeSection === "rounds" && (
          <div>
            <h2 className="text-lg font-black mb-4">🏆 Round History</h2>
            {winners.length === 0 ? (
              <div className="text-center py-24 text-white/25"><div className="text-5xl mb-4">🏆</div><div>No completed rounds yet</div></div>
            ) : (
              <div className="space-y-3">
                {winners.map((w, i) => (
                  <div key={i} className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-2xl">{i === 0 ? "🥇" : "🏆"}</div>
                      <div>
                        <div className="font-mono font-bold text-sm">{w}</div>
                        <div className="text-xs text-white/35">Round #{i + 1} Winner</div>
                      </div>
                    </div>
                    <span className="text-xs text-amber-400 font-bold">WINNER</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}