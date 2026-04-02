import { useState } from "react";

export default function PlayTab({
  account, players, myTickets, myEntries, ticketPrice,
  currentRound, lotteryState, loading, isOwner,
  latestWinner, onEnter, onPickWinner, onRollover, shortAddr,
}) {
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  return (
    <div>
      {/* How It Works Modal */}
      {showHowItWorks && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0f1220] border border-white/10 rounded-3xl p-8 max-w-lg w-full mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black">How DecentraLotto Works</h2>
              <button onClick={() => setShowHowItWorks(false)} className="text-white/30 hover:text-white/60 text-lg">✕</button>
            </div>
            <div className="space-y-4">
              {[
                { step: "1", icon: "🔗", title: "Connect Your Wallet", desc: "Click 'Connect Wallet' and approve MetaMask. Your wallet address becomes your identity — no username or password needed." },
                { step: "2", icon: "🎟️", title: "Buy an NFT Ticket", desc: "Pay 0.01 ETH to enter. A unique ERC-721 NFT ticket is instantly minted to your wallet. This is your proof of participation." },
                { step: "3", icon: "⏳", title: "Wait for the Draw", desc: "When enough players enter (minimum 2), the lottery manager triggers the draw. You can track all participants on-chain." },
                { step: "4", icon: "🎲", title: "Provably Fair Selection", desc: "A random winner is selected using a cryptographic hash of block data. The process is transparent and cannot be manipulated." },
                { step: "5", icon: "💰", title: "Automatic Prize Transfer", desc: "The entire prize pool is instantly transferred to the winner's wallet by the smart contract. No manual steps, no delays." },
                { step: "6", icon: "🔄", title: "New Round Begins", desc: "A new round starts automatically. If there were too few players, the prize rolls over to the next round." },
              ].map((s) => (
                <div key={s.step} className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-sm font-black shrink-0 mt-0.5">
                    {s.step}
                  </div>
                  <div>
                    <div className="font-bold text-sm mb-1">{s.icon} {s.title}</div>
                    <div className="text-xs text-white/45 leading-relaxed">{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowHowItWorks(false)}
              className="mt-6 w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-xl font-bold hover:opacity-90 transition"
            >
              Got it! Let's Play →
            </button>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {/* Buy Ticket Card */}
        <div className="bg-white/3 border border-white/8 rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="relative">
            <h3 className="text-lg font-bold mb-1">Enter the Lottery</h3>
            <p className="text-white/40 text-sm mb-5">Each ticket is a unique NFT minted to your wallet</p>

            <div className="mb-5 space-y-0">
              <div className="flex justify-between items-center py-3 border-b border-white/5">
                <span className="text-white/50 text-sm">Ticket Price</span>
                <div className="text-right">
                  <div className="font-bold text-white">{ticketPrice} ETH</div>
                  <div className="text-xs text-white/30">≈${(parseFloat(ticketPrice || 0) * 2480).toFixed(2)} USD</div>
                </div>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-white/5">
                <span className="text-white/50 text-sm">Your Entries</span>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className={`w-5 h-5 rounded-md ${
                        i < myEntries ? "bg-gradient-to-br from-purple-500 to-pink-500" : "bg-white/5 border border-white/10"
                      }`} />
                    ))}
                  </div>
                  <span className="text-sm font-bold text-white/70">{myEntries}/5</span>
                </div>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-white/50 text-sm">Current Round</span>
                <span className="font-bold text-purple-300">#{currentRound}</span>
              </div>
            </div>

            <button
              onClick={onEnter}
              disabled={loading || !account || lotteryState !== "OPEN" || myEntries >= 5}
              className="w-full py-4 rounded-xl font-bold text-base transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-[1.02]"
            >
              {loading       ? "⏳ Processing..."          :
               !account      ? "Connect Wallet to Play"    :
               myEntries >= 5 ? "Max Entries Reached"      :
               lotteryState !== "OPEN" ? "Lottery Closed"  :
               "🎟️ Buy Ticket — Enter Lottery"}
            </button>

            <button
              onClick={() => setShowHowItWorks(true)}
              className="mt-3 w-full py-2.5 rounded-xl text-sm text-white/40 hover:text-white/70 hover:bg-white/5 transition border border-white/5 hover:border-white/10"
            >
              ▶ How it Works
            </button>

            {/* My tickets */}
            {myTickets.length > 0 && (
              <div className="mt-4 pt-4 border-t border-white/5">
                <div className="text-xs text-white/30 mb-2 uppercase tracking-wider">My NFT Tickets This Session</div>
                <div className="flex flex-wrap gap-2">
                  {myTickets.map((id) => (
                    <div key={id} className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-lg px-3 py-1.5 text-xs font-bold text-purple-300">
                      🎫 #{id}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Winner Selection Panel */}
        <div className="bg-white/3 border border-white/8 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold">Winner Selection</h3>
            <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-1 rounded-full font-semibold">
              ✓ Provably Fair (VRF)
            </span>
          </div>

          <div className="bg-black/30 rounded-xl p-4 mb-4 text-center min-h-[120px] flex flex-col justify-center">
            {players.length === 0 ? (
              <div className="text-white/30">
                <div className="text-3xl mb-2">🎯</div>
                <div className="text-sm">Waiting for players...</div>
              </div>
            ) : (
              <div>
                <div className="space-y-1 opacity-20 mb-2">
                  {players.slice(0, 2).map((p, i) => (
                    <div key={i} className="text-xs font-mono text-white">{shortAddr(p)}</div>
                  ))}
                </div>
                <div className="text-lg font-black font-mono text-white bg-white/5 rounded-lg py-3 border border-white/10">
                  {shortAddr(players[Math.floor(Math.random() * players.length)])}
                </div>
                <div className="space-y-1 opacity-20 mt-2">
                  {players.slice(-2).map((p, i) => (
                    <div key={i} className="text-xs font-mono text-white">{shortAddr(p)}</div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-white/30 mb-4">
            <span className={`w-2 h-2 rounded-full ${players.length >= 2 ? "bg-emerald-400" : "bg-yellow-400"}`} />
            {players.length} player{players.length !== 1 ? "s" : ""} entered · Minimum 2 required to draw
          </div>

          {isOwner && (
            <div className="space-y-2">
              <button
                onClick={onPickWinner}
                disabled={loading || players.length < 2}
                className="w-full py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-lg shadow-amber-500/20"
              >
                {loading ? "⏳ Drawing..." : "🏆 Draw Winner Now"}
              </button>
              <button
                onClick={onRollover}
                disabled={loading || players.length >= 2}
                className="w-full py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white"
              >
                🔄 Rollover to Next Round
              </button>
              <p className="text-[10px] text-center text-white/20 mt-1">
                Owner controls — only visible to contract deployer
              </p>
            </div>
          )}

          {!isOwner && account && (
            <div className="text-center py-3 text-xs text-white/25 bg-white/3 rounded-xl border border-white/5">
              Winner is drawn by the contract owner
            </div>
          )}
        </div>
      </div>

      {/* Step cards */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {[
          { step: "01", icon: "🔗", title: "Connect Wallet", desc: "Link MetaMask to get started" },
          { step: "02", icon: "🎟️", title: "Buy NFT Ticket",  desc: "Pay ETH, receive unique NFT" },
          { step: "03", icon: "🏆", title: "Win Jackpot",     desc: "Smart contract picks winner" },
        ].map((s) => (
          <div key={s.step} className="bg-white/3 border border-white/6 rounded-2xl p-4 text-center hover:border-purple-500/30 transition-all cursor-pointer" onClick={() => setShowHowItWorks(true)}>
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="text-[10px] text-purple-400 font-bold tracking-widest mb-1">STEP {s.step}</div>
            <div className="font-bold text-sm mb-1">{s.title}</div>
            <div className="text-xs text-white/35">{s.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}