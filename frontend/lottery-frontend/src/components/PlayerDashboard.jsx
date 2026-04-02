import { useState } from "react";
import Hero from "./Hero";
import StatsCards from "./StatsCards";
import MainContent from "./MainContent";

export default function PlayerDashboard({
  account, lotteryContract, ticketContract, governanceContract,
  lotteryState, currentRound, prizePool, ticketPrice, players, winners,
  myTickets, myEntries, totalTickets, myBalance, loading, network, setNetwork,
  activeTab, setActiveTab, activities, txFeed, rpcFeed, shortAddr,
  onEnter, onConnect, onDisconnect,
}) {
  const [showWalletMenu, setShowWalletMenu] = useState(false);

  return (
    <>
      {/* Player Navbar */}
      <nav className="sticky top-0 z-40 border-b border-white/5 bg-[#080b14]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-lg">🎰</div>
            <div>
              <div className="font-black text-lg leading-none">
                <span className="text-white">Decentra</span>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">Lotto</span>
              </div>
              <div className="text-[10px] text-white/30 tracking-widest">BLOCKCHAIN POWERED · PROVABLY FAIR</div>
            </div>
          </div>

          {/* Nav links */}
          <div className="hidden md:flex items-center gap-1">
            {[["play","Play"],["tickets","Tickets"],["winners","Winners"],["fairness","Fairness"],["governance","Governance"]].map(([id, label]) => (
              <button key={id} onClick={() => { setActiveTab(id); setTimeout(() => document.getElementById("main-tabs-section")?.scrollIntoView({ behavior: "smooth" }), 50); }}
                className={`px-4 py-2 text-sm rounded-lg transition font-medium ${activeTab === id ? "text-white bg-white/10 border border-white/15" : "text-white/50 hover:text-white hover:bg-white/5"}`}>
                {label}
              </button>
            ))}
          </div>

          {/* Right */}
          <div className="flex items-center gap-3 shrink-0">
            <select value={network} onChange={e => setNetwork(e.target.value)}
              className="appearance-none bg-white/5 border border-white/10 text-white/60 text-xs rounded-xl px-2.5 py-1.5 pr-6 outline-none">
              {["Hardhat Local","Polygon Amoy","Ethereum"].map(n => <option key={n} className="bg-[#0f1220]">{n}</option>)}
            </select>

            {account ? (
              <div className="relative">
                <button onClick={() => setShowWalletMenu(!showWalletMenu)}
                  className="flex items-center gap-2 bg-white/5 border border-white/10 hover:border-white/20 rounded-xl px-3 py-2 transition">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <div className="text-left">
                    <div className="text-xs text-white/70 font-mono">{shortAddr(account)}</div>
                    <div className="text-[10px] text-emerald-400 font-bold">{myBalance} ETH</div>
                  </div>
                  <span className="text-white/30 text-xs">▾</span>
                </button>

                {showWalletMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowWalletMenu(false)} />
                    <div className="absolute right-0 top-full mt-2 w-60 bg-[#0f1220] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
                      {/* Wallet info panel */}
                      <div className="px-4 py-4 border-b border-white/5">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm">🦊</div>
                          <div>
                            <div className="text-xs font-bold">MetaMask</div>
                            <div className="text-[10px] font-mono text-white/40">{account?.slice(0,12)}...</div>
                          </div>
                        </div>
                        {/* Balance display */}
                        <div className="bg-black/30 rounded-xl p-3">
                          <div className="text-[10px] text-white/30 mb-1">Wallet Balance</div>
                          <div className="text-xl font-black text-white">{myBalance} <span className="text-sm text-white/40">ETH</span></div>
                          <div className="text-xs text-white/25 mt-0.5">≈ ${(parseFloat(myBalance || 0) * 2480).toFixed(2)} USD</div>
                        </div>
                        {myTickets.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {myTickets.map(id => (
                              <span key={id} className="text-[10px] bg-purple-500/15 border border-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full">🎫 #{id}</span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button onClick={() => { navigator.clipboard.writeText(account); setShowWalletMenu(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-white/55 hover:text-white hover:bg-white/5 transition">📋 Copy Address</button>
                      <button onClick={() => { if (window.ethereum) window.ethereum.request({ method: "wallet_requestPermissions", params: [{ eth_accounts: {} }] }); setShowWalletMenu(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-white/55 hover:text-white hover:bg-white/5 transition">🔄 Switch Account</button>
                      <div className="border-t border-white/5" />
                      <button onClick={() => { onDisconnect(); setShowWalletMenu(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-red-400 hover:bg-red-500/5 transition">🔌 Disconnect</button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button onClick={onConnect}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-sm font-bold px-5 py-2 rounded-xl transition shadow-lg shadow-purple-500/25 hover:scale-105">
                ⬡ Connect Wallet
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Lottery not started notice */}
      {lotteryState === "WAITING" && (
        <div className="max-w-7xl mx-auto px-4 mt-4">
          <div className="bg-yellow-500/8 border border-yellow-500/20 rounded-xl px-5 py-3 text-sm text-yellow-300 flex items-center gap-3">
            <span className="text-xl">⏳</span>
            <div>
              <span className="font-bold">Lottery hasn't started yet</span>
              <span className="text-yellow-400/60 ml-2">— The admin will start the game shortly. Stay tuned!</span>
            </div>
          </div>
        </div>
      )}

      <Hero prizePool={prizePool} onEnter={onEnter} account={account} loading={loading} lotteryState={lotteryState} />
      <StatsCards currentRound={currentRound} prizePool={prizePool} players={players} lotteryState={lotteryState} totalTickets={totalTickets} />

      <MainContent
        account={account}
        players={players}
        winners={winners}
        myTickets={myTickets}
        myEntries={myEntries}
        ticketPrice={ticketPrice}
        currentRound={currentRound}
        lotteryState={lotteryState}
        loading={loading}
        isOwner={false}
        latestWinner={null}
        onEnter={onEnter}
        onPickWinner={() => {}}
        onRollover={() => {}}
        shortAddr={shortAddr}
        governanceContract={governanceContract}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activities={activities}
        txFeed={txFeed}
        totalTickets={totalTickets}
        prizePool={prizePool}
      />
    </>
  );
}