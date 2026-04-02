import { useState } from "react";
import { CONTRACT_ADDRESSES } from "../../contracts";

export function TicketsTab({ myTickets, currentRound, account, shortAddr }) {
  if (myTickets.length === 0) {
    return (
      <div className="text-center py-20 text-white/30">
        <div className="text-5xl mb-4">🎫</div>
        <div className="text-lg font-semibold mb-2">No tickets yet</div>
        <div className="text-sm">Buy a ticket to participate in the lottery</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {myTickets.map((id) => (
        <div
          key={id}
          className="relative bg-gradient-to-br from-purple-900/30 to-pink-900/20 border border-purple-500/20 rounded-2xl p-5 overflow-hidden group hover:border-purple-400/40 hover:scale-[1.03] transition-all duration-200 cursor-pointer"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl" />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <span className="text-2xl">🎫</span>
              <span className="text-xs bg-purple-500/20 border border-purple-500/30 text-purple-300 px-2 py-1 rounded-full font-bold">NFT</span>
            </div>
            <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-pink-300 mb-1">#{id}</div>
            <div className="text-xs text-white/40 mb-3">Ticket ID</div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-white/35">Round</span>
                <span className="text-white/70 font-semibold">#{currentRound}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-white/35">Owner</span>
                <span className="text-purple-300 font-mono">{shortAddr(account)}</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="text-xs text-white/30">Active</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function WinnersTab({ winners, shortAddr }) {
  if (winners.length === 0) {
    return (
      <div className="text-center py-20 text-white/30">
        <div className="text-5xl mb-4">🏆</div>
        <div className="text-lg font-semibold mb-2">No winners yet</div>
        <div className="text-sm">Be the first to win the jackpot!</div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {winners.map((w, i) => (
        <div
          key={i}
          className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
            i === 0
              ? "bg-amber-500/8 border-amber-500/20"
              : "bg-white/3 border-white/6 hover:border-white/12"
          }`}
        >
          <div className="flex items-center gap-4">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
              i === 0 ? "bg-amber-500/20" : "bg-white/5"
            }`}>
              {i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉"}
            </div>
            <div>
              <div className="font-mono text-sm text-white font-bold">{w}</div>
              <div className="text-xs text-white/35 mt-0.5">Round #{i + 1} · Winner</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {i === 0 && (
              <span className="text-xs bg-amber-500/15 border border-amber-500/25 text-amber-400 px-2 py-1 rounded-full font-semibold">LATEST</span>
            )}
            <button className="text-xs text-white/30 hover:text-white/60 transition">🔗 Explorer</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FairnessTab() {
  const vrfData = {
    requestId: "0xabc123...def456",
    randomNumber: "83920123847561029384756102938475610293",
    winnerTx: "0x9f3...2266abc",
    blockNumber: "18924501",
  };

  return (
    <div className="space-y-4">
      {/* VRF Panel */}
      <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-xl">🔐</div>
          <div>
            <h3 className="font-bold">Fairness (Chainlink VRF)</h3>
            <p className="text-xs text-white/40">Verifiable random function — cryptographically provable</p>
          </div>
        </div>

        <div className="space-y-3">
          {[
            { label: "Randomness Source", value: "Chainlink VRF v2", copy: false, highlight: true },
            { label: "Request ID", value: vrfData.requestId, copy: true },
            { label: "Random Number", value: vrfData.randomNumber.slice(0, 20) + "...", copy: true, mono: true, color: "text-emerald-400" },
            { label: "Winner Tx", value: vrfData.winnerTx, copy: true },
            { label: "Block Number", value: vrfData.blockNumber, copy: false },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between bg-white/3 rounded-xl px-4 py-3">
              <span className="text-xs text-white/40 w-36 shrink-0">{item.label}</span>
              <span className={`text-xs font-mono flex-1 text-right ${item.color || "text-white/70"} ${item.highlight ? "font-bold" : ""}`}>
                {item.value}
              </span>
              {item.copy && (
                <button className="ml-3 text-white/20 hover:text-white/50 transition text-xs">⎘</button>
              )}
            </div>
          ))}
        </div>

        <button className="mt-4 w-full flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 py-3 rounded-xl text-sm font-semibold transition">
          🔍 Verify on Polygonscan ↗
        </button>
      </div>

      {/* Contract Addresses */}
      <div className="bg-white/3 border border-white/8 rounded-2xl p-6">
        <h3 className="font-bold mb-4">Smart Contract Addresses</h3>
        <div className="space-y-3">
          {[
            { name: "🎯 Lottery Contract", addr: CONTRACT_ADDRESSES.lottery },
            { name: "🎫 NFT Ticket Contract", addr: CONTRACT_ADDRESSES.lotteryTicket },
            { name: "🗳️ Governance Contract", addr: CONTRACT_ADDRESSES.governance },
          ].map((c) => (
            <div key={c.name} className="bg-black/20 rounded-xl p-3">
              <div className="text-xs text-white/40 mb-1">{c.name}</div>
              <div className="text-xs font-mono text-purple-300 break-all">{c.addr}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Security Features */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: "🛡️", title: "Reentrancy Guard", desc: "Prevents recursive attack exploits" },
          { icon: "🤖", title: "Anti-Bot (Max 5)", desc: "Per-wallet entry limits enforced" },
          { icon: "⏸️", title: "Emergency Pause", desc: "Circuit breaker if exploit found" },
          { icon: "🔑", title: "Access Control", desc: "Role-based function permissions" },
        ].map((f) => (
          <div key={f.title} className="bg-white/3 border border-white/6 rounded-xl p-4">
            <div className="text-xl mb-2">{f.icon}</div>
            <div className="font-semibold text-sm mb-1">{f.title}</div>
            <div className="text-xs text-white/35">{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GovernanceTab({ account, governanceContract }) {
  const [proposals] = useState([
    { id: 1, title: "Increase Ticket Price to 0.02 ETH", votesFor: 421, votesAgainst: 228, status: "ACTIVE", yourVote: null },
    { id: 2, title: "Change Max Entries to 10 per round", votesFor: 355, votesAgainst: 82, status: "ACTIVE", yourVote: null },
    { id: 3, title: "Add jackpot rollover feature", votesFor: 580, votesAgainst: 120, status: "PASSED", yourVote: "FOR" },
  ]);
  const [votePower] = useState("1.25 VP");

  const totalVotes = (p) => p.votesFor + p.votesAgainst;
  const forPct = (p) => Math.round((p.votesFor / totalVotes(p)) * 100);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold">DAO Governance</h3>
          <p className="text-xs text-white/40">Help shape the future of DecentraLotto</p>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-4 py-2 text-right">
          <div className="text-xs text-white/40">Your Voting Power</div>
          <div className="font-bold text-purple-300">{votePower}</div>
        </div>
      </div>

      {/* Proposals */}
      {proposals.map((p) => (
        <div key={p.id} className={`border rounded-2xl p-5 transition-all ${
          p.status === "PASSED"
            ? "bg-emerald-500/5 border-emerald-500/15"
            : "bg-white/3 border-white/8 hover:border-white/15"
        }`}>
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="font-semibold text-sm mb-1">{p.title}</div>
              <div className="text-xs text-white/35">Proposal #{p.id}</div>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full font-bold border ${
              p.status === "PASSED"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                : "bg-blue-500/10 border-blue-500/20 text-blue-400"
            }`}>
              {p.status}
            </span>
          </div>

          {/* Vote bar */}
          <div className="mb-4">
            <div className="flex justify-between text-xs text-white/40 mb-1.5">
              <span>FOR — {forPct(p)}% ({p.votesFor} votes)</span>
              <span>{100 - forPct(p)}% ({p.votesAgainst} votes) — AGAINST</span>
            </div>
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all"
                style={{ width: `${forPct(p)}%` }}
              />
            </div>
          </div>

          {p.status === "ACTIVE" && account && !p.yourVote && (
            <div className="flex gap-2">
              <button className="flex-1 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold hover:bg-emerald-500/20 transition">
                ✓ Vote FOR
              </button>
              <button className="flex-1 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold hover:bg-red-500/20 transition">
                ✗ Vote AGAINST
              </button>
            </div>
          )}

          {p.yourVote && (
            <div className="text-xs text-white/30 text-center">You voted: <span className="text-emerald-400 font-bold">{p.yourVote}</span></div>
          )}
        </div>
      ))}

      {/* Create Proposal */}
      {account && (
        <button className="w-full py-4 border border-dashed border-white/15 rounded-2xl text-white/30 hover:text-white/50 hover:border-white/25 transition text-sm font-semibold">
          + Create New Proposal
        </button>
      )}
    </div>
  );
}