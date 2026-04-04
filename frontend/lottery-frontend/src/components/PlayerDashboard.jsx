import { useState, useEffect } from "react";
import Hero from "./Hero";
import StatsCards from "./StatsCards";
import MainContent from "./MainContent";

/**
 * PlayerDashboard
 * - lotteryState comes from App.jsx (polled from contract every 3s)
 * - "Lottery not open" banner only shows when state is truly WAITING
 * - Polls localStorage for draw results every 2s
 * - No duplicate navbar
 */
export default function PlayerDashboard({
  account, lotteryContract, ticketContract, governanceContract,
  lotteryState, currentRound, prizePool, ticketPrice, players, winners,
  myTickets, myEntries, totalTickets, myBalance, loading, network, setNetwork,
  activeTab, setActiveTab, activities, txFeed, rpcFeed, shortAddr,
  onEnter, onConnect, onDisconnect,
}) {
  const [drawResult, setDrawResult] = useState(null); // "won"|"lost"|"general"|null
  const [drawData, setDrawData]     = useState(null);
  const [dismissed, setDismissed]   = useState(false);

  // Poll localStorage for draw results every 2s
  useEffect(() => {
    if (!account) return;
    const check = () => {
      try {
        const raw = localStorage.getItem("decentralotto_notifications");
        if (!raw) return;
        const notifs = JSON.parse(raw);
        const latest = notifs.find(n => n.type === "draw_result");
        if (!latest) return;

        const dismissedId = sessionStorage.getItem("dismissed_draw");
        if (dismissedId === latest.id) return;

        setDrawData(latest);
        const addr = account.toLowerCase();
        if (latest.winner?.toLowerCase() === addr) {
          setDrawResult("won");  setDismissed(false);
        } else if (latest.participants?.map(p => p.toLowerCase()).includes(addr)) {
          setDrawResult("lost"); setDismissed(false);
        } else {
          setDrawResult("general"); setDismissed(false);
        }
      } catch {}
    };
    check();
    const t = setInterval(check, 2000);
    return () => clearInterval(t);
  }, [account]);

  const handleDismiss = () => {
    if (drawData) sessionStorage.setItem("dismissed_draw", drawData.id);
    setDismissed(true);
  };

  const showBanner = drawResult && drawData && !dismissed;

  // Determine whether to show "not open" warning
  // Only show if state is genuinely WAITING or CLOSED — not OPEN or CALCULATING
  const showNotOpenWarning = lotteryState === "WAITING";

  return (
    <div>
      {/* Lottery not started yet */}
      {showNotOpenWarning && (
        <div className="max-w-7xl mx-auto px-4 mt-4">
          <div className="bg-yellow-500/8 border border-yellow-500/20 rounded-xl px-5 py-3 text-sm text-yellow-300 flex items-center gap-3">
            <span className="text-xl">⏳</span>
            <div>
              <span className="font-bold">Lottery hasn't started yet</span>
              <span className="text-yellow-400/60 ml-2">
                — The admin will start the game shortly. State: <span className="font-mono">{lotteryState}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Draw Result Banner */}
      {showBanner && (
        <div className="max-w-7xl mx-auto px-4 mt-4">
          <div
            className={`relative rounded-2xl p-5 border ${
              drawResult === "won"
                ? "bg-gradient-to-r from-amber-500/15 to-orange-500/10 border-amber-500/40"
                : drawResult === "lost"
                ? "bg-red-500/8 border-red-500/25"
                : "bg-white/5 border-white/15"
            }`}
            style={{ animation: "bannerIn 0.35s ease-out" }}
          >
            <button onClick={handleDismiss}
              className="absolute top-3 right-3 text-white/25 hover:text-white/60 transition text-sm">✕</button>

            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${
                drawResult === "won" ? "bg-amber-500/20" : drawResult === "lost" ? "bg-red-500/15" : "bg-white/8"
              }`}>
                {drawResult === "won" ? "🏆" : drawResult === "lost" ? "😔" : "🎲"}
              </div>

              <div className="flex-1">
                <div className={`text-base font-black mb-0.5 ${
                  drawResult === "won" ? "text-amber-300" : drawResult === "lost" ? "text-red-300" : "text-white"
                }`}>
                  {drawResult === "won"     ? "🎉 You Won the Lottery!"
                  : drawResult === "lost"   ? "Better Luck Next Time"
                  : `Round #${drawData?.round} Draw Complete`}
                </div>
                {drawResult === "won" && (
                  <div className="text-sm text-white/60">
                    Prize: <span className="text-amber-300 font-bold">{drawData?.prize} ETH</span>
                    {" · "}Ticket <span className="text-purple-300">#{drawData?.ticketId}</span>
                    {" · "}Transferred to your wallet automatically ✅
                  </div>
                )}
                {drawResult === "lost" && (
                  <div className="text-sm text-white/50">
                    Winner: <span className="text-amber-300 font-mono">{shortAddr(drawData?.winner)}</span>
                    {" · "}Prize: {drawData?.prize} ETH · Round #{drawData?.round} · Try again next round!
                  </div>
                )}
                {drawResult === "general" && (
                  <div className="text-sm text-white/50">
                    Winner: <span className="text-amber-300 font-mono">{shortAddr(drawData?.winner)}</span>
                    {" · "}{drawData?.prize} ETH transferred · Round #{drawData?.round}
                  </div>
                )}
              </div>

              {drawResult === "won" && (
                <div className="shrink-0 text-right">
                  <div className="text-2xl font-black text-amber-300">+{drawData?.prize} ETH</div>
                  <div className="text-[10px] text-white/30">credited to wallet</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Hero
        prizePool={prizePool}
        onEnter={onEnter}
        account={account}
        loading={loading}
        lotteryState={lotteryState}
      />

      <StatsCards
        currentRound={currentRound}
        prizePool={prizePool}
        players={players}
        lotteryState={lotteryState}
        totalTickets={totalTickets}
      />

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

      <style>{`
        @keyframes bannerIn {
          from { transform: translateY(-12px); opacity: 0; }
          to   { transform: translateY(0);     opacity: 1; }
        }
      `}</style>
    </div>
  );
}