import { useState, useEffect } from "react";
import WinnerSpinner from "../WinnerSpinner";

const RPC_COLOR = {
  rpc:    "text-cyan-400",
  tx:     "text-amber-300",
  wallet: "text-emerald-400",
  system: "text-white/50",
};

export default function AdminDashboard({
  account, lotteryState, currentRound, prizePool,
  players, winners, totalTickets, loading,
  activities, txFeed, rpcFeed, shortAddr,
  activeTab, setActiveTab,
  onStartGame, onPickWinner, onRollover,
  // NEW prop — stop/reset game
  onStopGame,
}) {
  const [rpcFilter, setRpcFilter]           = useState("all");
  const [isDrawing, setIsDrawing]           = useState(false);
  const [drawingWinner, setDrawingWinner]   = useState(null);
  const [showSpinner, setShowSpinner]       = useState(false);
  const [isStopping, setIsStopping]         = useState(false);

  // Read last winner from localStorage on mount (persists across restart)
  const [lastWinner, setLastWinner] = useState(
    () => localStorage.getItem("decentralotto_last_winner") || null
  );

  // Keep lastWinner in sync when winners prop changes
  useEffect(() => {
    if (winners.length > 0) {
      const w = winners[winners.length - 1];
      setLastWinner(w);
      localStorage.setItem("decentralotto_last_winner", w);
    }
  }, [winners]);

  const filteredRpc = rpcFilter === "all"
    ? rpcFeed
    : rpcFeed.filter(r => r.type === rpcFilter);

  // ── Pick winner with animation ───────────────────────────────
  const handlePickWinner = async () => {
    setIsDrawing(true);
    setShowSpinner(true);
    try {
      await onPickWinner();
      // Winner will appear via WinnerPicked event → localStorage
      setTimeout(() => {
        const w = localStorage.getItem("decentralotto_last_winner");
        setDrawingWinner(w);
        setLastWinner(w);
      }, 400);
    } catch {
      setShowSpinner(false);
      setIsDrawing(false);
    }
  };

  const handleSpinnerDone = () => {
    setShowSpinner(false);
    setIsDrawing(false);
  };

  // ── Stop / Reset game ────────────────────────────────────────
  const handleStopGame = async () => {
    if (!window.confirm("Stop the current game and refund all players?")) return;
    setIsStopping(true);
    try {
      await onStopGame();
      setLastWinner(null);
      localStorage.removeItem("decentralotto_last_winner");
    } finally {
      setIsStopping(false);
    }
  };

  // Unique player count = addresses that appear at least once
  const uniquePlayers = [...new Set(players)].length;

  return (
    <div className="min-h-screen">
      {/* Winner spinner overlay */}
      {showSpinner && (
        <WinnerSpinner
          players={players}
          winner={drawingWinner || lastWinner}
          onDone={handleSpinnerDone}
          shortAddr={shortAddr}
        />
      )}

      <div className="max-w-full px-6 py-5">

        {/* ── OVERVIEW ─────────────────────────────────────────── */}
        {activeTab === "overview" && (
          <div>
            <div className="mb-5">
              <h1 className="text-xl font-black">Lottery Control Panel</h1>
              <p className="text-xs text-white/35">
                Manage all lottery operations. Admin wallet cannot participate as a player.
              </p>
            </div>

            {/* Last winner banner */}
            {lastWinner && (
              <div className="mb-5 bg-amber-500/8 border border-amber-500/25 rounded-2xl px-5 py-3 flex items-center gap-3">
                <span className="text-2xl">🏆</span>
                <div>
                  <div className="text-xs text-amber-400/60 uppercase tracking-wider mb-0.5">Last Round Winner</div>
                  <div className="font-mono font-bold text-amber-300">{lastWinner}</div>
                </div>
                <div className="ml-auto text-xs bg-amber-500/15 border border-amber-500/25 text-amber-400 px-2.5 py-1 rounded-full font-bold">
                  WINNER
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-5 gap-3 mb-6">
              {[
                { label: "Round",         value: `#${currentRound}`,      color: "text-purple-300",  icon: "🎯" },
                { label: "Prize Pool",    value: `${prizePool} ETH`,      color: "text-emerald-300", icon: "💰" },
                { label: "Ticket Slots",  value: players.length,          color: "text-blue-300",    icon: "🎫" },
                { label: "Unique Players",value: uniquePlayers,           color: "text-pink-300",    icon: "👥" },
                {
                  label: "State",
                  value: lotteryState,
                  icon: "🔵",
                  color:
                    lotteryState === "OPEN"    ? "text-emerald-400" :
                    lotteryState === "WAITING" ? "text-gray-400"    :
                    "text-yellow-400",
                },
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
                <div className="bg-white/3 border border-amber-500/20 rounded-2xl p-5">
                  <h3 className="font-bold mb-1 text-amber-300">🎮 Game Controls</h3>
                  <p className="text-[11px] text-white/35 mb-4">Admin starts and manages each round</p>

                  <div className="space-y-2.5">
                    {/* Start Game */}
                    <button
                      onClick={onStartGame}
                      disabled={loading || isDrawing || isStopping || lotteryState === "OPEN"}
                      className="w-full py-3 rounded-xl font-bold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white"
                    >
                      {lotteryState === "OPEN" ? "✅ Game Running" : "▶ Start Game"}
                    </button>

                    {/* Pick Winner */}
                    <button
                      onClick={handlePickWinner}
                      disabled={loading || isDrawing || isStopping || uniquePlayers < 2 || lotteryState !== "OPEN"}
                      className="w-full py-3 rounded-xl font-bold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 text-white flex items-center justify-center gap-2"
                    >
                      {isDrawing ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Drawing...
                        </>
                      ) : "🏆 Pick Winner Now"}
                    </button>

                    {/* Rollover */}
                    <button
                      onClick={onRollover}
                      disabled={loading || isDrawing || isStopping || uniquePlayers >= 2 || lotteryState !== "OPEN"}
                      className="w-full py-3 rounded-xl font-bold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed bg-white/5 border border-white/15 text-white/60 hover:bg-white/10"
                    >
                      🔄 Rollover Round
                    </button>

                    {/* Stop / Reset Game — NEW */}
                    <button
                      onClick={handleStopGame}
                      disabled={loading || isDrawing || isStopping || (lotteryState !== "OPEN" && lotteryState !== "CALCULATING")}
                      className="w-full py-3 rounded-xl font-bold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed bg-red-500/10 border border-red-500/25 text-red-400 hover:bg-red-500/20 flex items-center justify-center gap-2"
                    >
                      {isStopping ? (
                        <>
                          <div className="w-4 h-4 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                          Stopping...
                        </>
                      ) : "⏹ Stop Game / Reset Round"}
                    </button>
                  </div>

                  <div className="mt-3 p-2.5 bg-amber-500/5 border border-amber-500/15 rounded-xl">
                    <div className="text-[10px] text-amber-400/70 font-semibold mb-1">⚠️ Admin Restriction</div>
                    <div className="text-[10px] text-white/30">
                      This wallet cannot enter the lottery. Admin role is management only.
                    </div>
                  </div>

                  <div className="mt-2 p-2.5 bg-blue-500/5 border border-blue-500/15 rounded-xl">
                    <div className="text-[10px] text-blue-400/70 font-semibold mb-1">ℹ️ Fair Randomness</div>
                    <div className="text-[10px] text-white/30">
                      Winner selected by random index from ticket pool. Multiple tickets = proportionally higher win chance.
                    </div>
                  </div>
                </div>

                {/* Live activity */}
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
                  <h3 className="font-bold">🎫 Ticket Pool — Round #{currentRound}</h3>
                  <div className="flex gap-2">
                    <span className="text-xs bg-purple-500/15 border border-purple-500/20 text-purple-300 px-2.5 py-1 rounded-full font-bold">
                      {players.length} tickets
                    </span>
                    <span className="text-xs bg-blue-500/15 border border-blue-500/20 text-blue-300 px-2.5 py-1 rounded-full font-bold">
                      {uniquePlayers} players
                    </span>
                  </div>
                </div>

                {players.length === 0 ? (
                  <div className="text-center py-12 text-white/25">
                    <div className="text-4xl mb-3">🎫</div>
                    <div className="text-sm">
                      {lotteryState === "WAITING"
                        ? "Start the game for players to enter"
                        : "Waiting for players to buy tickets..."}
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Unique players with ticket counts */}
                    <div className="space-y-2 max-h-72 overflow-y-auto mb-3">
                      {[...new Set(players)].map((p, i) => {
                        const count = players.filter(x => x.toLowerCase() === p.toLowerCase()).length;
                        const pct   = ((count / players.length) * 100).toFixed(1);
                        const isWinner = lastWinner && p.toLowerCase() === lastWinner.toLowerCase();
                        return (
                          <div key={i}
                            className={`flex items-center justify-between bg-black/20 border rounded-xl px-4 py-2.5 transition ${
                              isWinner ? "border-amber-500/40 bg-amber-500/8" : "border-white/5 hover:border-white/10"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-xs font-black">
                                {i + 1}
                              </div>
                              <span className="font-mono text-sm text-white/70">{p}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {isWinner && (
                                <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold animate-pulse">
                                  🏆 WINNER
                                </span>
                              )}
                              <span className="text-[10px] text-purple-300 bg-purple-500/15 border border-purple-500/20 px-2 py-0.5 rounded-full font-bold">
                                {count} ticket{count !== 1 ? "s" : ""}
                              </span>
                              <span className="text-[10px] text-white/35">
                                {pct}% chance
                              </span>
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Win probability bar */}
                    {players.length > 0 && (
                      <div className="bg-black/20 rounded-xl p-3">
                        <div className="text-[10px] text-white/30 mb-2">Win Probability Distribution</div>
                        <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
                          {[...new Set(players)].map((p, i) => {
                            const count = players.filter(x => x.toLowerCase() === p.toLowerCase()).length;
                            const pct   = (count / players.length) * 100;
                            const colors = ["bg-purple-400","bg-pink-400","bg-blue-400","bg-emerald-400","bg-amber-400"];
                            return (
                              <div key={i} className={`${colors[i % colors.length]} transition-all`}
                                style={{ width: `${pct}%` }}
                                title={`${shortAddr(p)}: ${pct.toFixed(1)}%`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {uniquePlayers >= 2 && lotteryState === "OPEN" && (
                  <div className="mt-4 p-3 bg-emerald-500/8 border border-emerald-500/20 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                    <span>✅</span>
                    Ready to draw — {uniquePlayers} unique players, {players.length} total tickets.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── RPC TERMINAL ─────────────────────────────────────── */}
        {activeTab === "terminal" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-black">💻 RPC Terminal</h2>
                <p className="text-xs text-white/35">Live Ethereum JSON-RPC call feed</p>
              </div>
              <div className="flex gap-2">
                {["all","rpc","tx","wallet"].map(f => (
                  <button key={f} onClick={() => setRpcFilter(f)}
                    className={`px-3 py-1.5 text-xs rounded-lg border transition font-medium ${
                      rpcFilter === f
                        ? "bg-purple-500/20 border-purple-500/30 text-purple-300"
                        : "bg-white/3 border-white/10 text-white/40 hover:text-white/60"
                    }`}>
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-[#0a0d0f] border border-white/10 rounded-2xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/8 bg-white/3">
                <div className="w-3 h-3 rounded-full bg-red-500/60" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/60" />
                <span className="ml-2 text-xs text-white/30 font-mono">hardhat node — RPC: http://127.0.0.1:8545</span>
                <div className="ml-auto flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-white/25">LIVE</span>
                </div>
              </div>
              <div className="p-4 h-[520px] overflow-y-auto font-mono text-xs space-y-0.5">
                {filteredRpc.length === 0 ? (
                  <div className="text-white/20 text-center py-20">No {rpcFilter} events yet.</div>
                ) : filteredRpc.map(entry => (
                  <div key={entry.id} className="group hover:bg-white/3 rounded px-2 py-1 transition">
                    <div className={`font-bold ${RPC_COLOR[entry.type] || "text-white/50"}`}>
                      {entry.method}
                      <span className="text-white/20 font-normal ml-2 text-[10px]">{entry.time}</span>
                    </div>
                    {entry.details && entry.details.split("\n").map((line, i) => (
                      <div key={i} className={`pl-4 ${
                        line.trim().startsWith("Contract call:") ? "text-white/70" :
                        line.trim().startsWith("From:") || line.trim().startsWith("To:") ? "text-emerald-400/70" :
                        line.trim().startsWith("Winner:") || line.trim().startsWith("Prize:") ? "text-amber-400/80" :
                        "text-white/45"
                      }`}>
                        {line.startsWith("  ") ? line : `  ${line}`}
                      </div>
                    ))}
                    {entry.result && <div className="text-white/25 pl-4 truncate">→ {entry.result}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TX LOG ───────────────────────────────────────────── */}
        {activeTab === "txlog" && (
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-black">📋 Transaction Log</h2>
              <p className="text-xs text-white/35">All contract calls</p>
            </div>
            {txFeed.length === 0 ? (
              <div className="text-center py-20 text-white/25">No transactions yet.</div>
            ) : (
              <div className="space-y-3">
                {txFeed.map(tx => (
                  <div key={tx.id} className={`border rounded-xl p-4 ${
                    tx.type === "entry"   ? "bg-purple-500/5 border-purple-500/20" :
                    tx.type === "winner"  ? "bg-amber-500/5  border-amber-500/20"  :
                    tx.type === "admin"   ? "bg-blue-500/5   border-blue-500/20"   :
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
                    {tx.hash && (
                      <div className="mt-2 bg-black/20 rounded-lg p-2 flex justify-between items-center">
                        <div>
                          <div className="text-[9px] text-white/25">Tx Hash</div>
                          <div className="text-[11px] font-mono text-white/40">{tx.hash.slice(0, 22)}...</div>
                        </div>
                        <button onClick={() => navigator.clipboard.writeText(tx.hash)} className="text-white/20 hover:text-white/50 text-xs ml-2">⎘</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── PLAYERS ──────────────────────────────────────────── */}
        {activeTab === "players" && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black">👥 Players — Round #{currentRound}</h2>
                <p className="text-xs text-white/35">Each ticket = one entry in the draw pool</p>
              </div>
              <div className="flex gap-2">
                <span className="bg-purple-500/15 border border-purple-500/20 text-purple-300 text-sm font-bold px-4 py-2 rounded-xl">{players.length} tickets</span>
                <span className="bg-blue-500/15 border border-blue-500/20 text-blue-300 text-sm font-bold px-4 py-2 rounded-xl">{uniquePlayers} players</span>
              </div>
            </div>
            {players.length === 0 ? (
              <div className="text-center py-24 text-white/25">
                <div className="text-5xl mb-4">👥</div>
                <div>{lotteryState === "WAITING" ? "Start the game first" : "No players yet"}</div>
              </div>
            ) : (
              <div className="grid gap-3">
                {[...new Set(players)].map((p, i) => {
                  const count = players.filter(x => x.toLowerCase() === p.toLowerCase()).length;
                  return (
                    <div key={i} className="flex items-center justify-between bg-white/3 border border-white/8 rounded-xl px-5 py-3 hover:border-white/15 transition">
                      <div className="flex items-center gap-4">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-black">{i + 1}</div>
                        <div>
                          <div className="font-mono text-sm text-white/80 font-bold">{p}</div>
                          <div className="text-[11px] text-white/30 mt-0.5">
                            {count} ticket{count !== 1 ? "s" : ""} · {((count / players.length) * 100).toFixed(1)}% win chance
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-purple-500/15 border border-purple-500/20 text-purple-300 px-2.5 py-1 rounded-full">{count}×</span>
                        <div className="w-2 h-2 rounded-full bg-emerald-400" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── ROUNDS ───────────────────────────────────────────── */}
        {activeTab === "rounds" && (
          <div>
            <h2 className="text-lg font-black mb-4">🏆 Round History</h2>
            {winners.length === 0 ? (
              <div className="text-center py-24 text-white/25">
                <div className="text-5xl mb-4">🏆</div>
                <div>No completed rounds yet</div>
              </div>
            ) : (
              <div className="space-y-3">
                {winners.map((w, i) => (
                  <div key={i} className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-2xl">{i === winners.length - 1 ? "🥇" : "🏆"}</div>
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