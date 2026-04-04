  import PlayTab from "./tabs/PlayTab";
  import TicketsTab from "./tabs/TicketsTab";
  import WinnersTab from "./tabs/WinnersTab";
  import FairnessTab from "./tabs/FairnessTab";
  import GovernanceTab from "./tabs/GovernanceTab";
  import LeftSidebar from "./LeftSidebar";
  import RightSidebar from "./RightSidebar";

  const TABS = [
    { id: "play",       label: "🎮 Play" },
    { id: "tickets",    label: "🎫 Tickets" },
    { id: "winners",    label: "🏆 Winners" },
    { id: "fairness",   label: "🔍 Fairness" },
    { id: "governance", label: "🗳️ Governance" },
  ];

  export default function MainContent({
    account, players, winners, myTickets, myEntries, ticketPrice,
    currentRound, lotteryState, loading, isOwner, latestWinner,
    onEnter, onPickWinner, onRollover, shortAddr, governanceContract,
    activeTab, setActiveTab, activities, txFeed, totalTickets, prizePool,
  }) {
    return (
      <div id="main-tabs-section" className="max-w-7xl mx-auto px-4 py-6">
        {/* 3-column layout matching reference screenshot */}
        <div className="flex gap-5">

          {/* LEFT: Activity + Fraud sidebar */}
          <div className="w-56 shrink-0 hidden xl:block">
            <LeftSidebar
              activities={activities}
              txFeed={txFeed}
              players={players}
              shortAddr={shortAddr}
            />
          </div>

          {/* CENTER: Tabs + content */}
          <div className="flex-1 min-w-0">
            {/* Tab bar */}
            <div className="flex gap-1 bg-white/3 border border-white/6 rounded-2xl p-1 mb-5 overflow-x-auto">
              {TABS.map((tab) => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 whitespace-nowrap px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    activeTab === tab.id
                      ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25"
                      : "text-white/40 hover:text-white/70 hover:bg-white/5"
                  }`}>
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            {activeTab === "play" && (
              <PlayTab
                account={account} players={players} myTickets={myTickets}
                myEntries={myEntries} ticketPrice={ticketPrice} currentRound={currentRound}
                lotteryState={lotteryState} loading={loading} isOwner={isOwner}
                onEnter={onEnter} onPickWinner={onPickWinner} onRollover={onRollover}
                shortAddr={shortAddr} latestWinner={latestWinner}
              />
            )}
            {activeTab === "tickets" && (
              <TicketsTab myTickets={myTickets} currentRound={currentRound} account={account} shortAddr={shortAddr} />
            )}
            {activeTab === "winners" && (
              <WinnersTab winners={winners} shortAddr={shortAddr} />
            )}
            {activeTab === "fairness" && (
              <FairnessTab txFeed={txFeed} shortAddr={shortAddr} />
            )}
            {activeTab === "governance" && (
              <GovernanceTab account={account} governanceContract={governanceContract} />
            )}
          </div>

          {/* RIGHT: Fairness data + Analytics */}
          <div className="w-64 shrink-0 hidden lg:block">
            <RightSidebar
              txFeed={txFeed}
              players={players}
              winners={winners}
              totalTickets={totalTickets}
              prizePool={prizePool}
              shortAddr={shortAddr}
              currentRound={currentRound}
            />
          </div>

        </div>
      </div>
    );
  }