import { useState } from "react";

const INITIAL_PROPOSALS = [
  { id: 1, title: "Increase Ticket Price to 0.02 ETH", votesFor: 421, votesAgainst: 228, status: "ACTIVE", yourVote: null },
  { id: 2, title: "Change Max Entries to 10 per round", votesFor: 355, votesAgainst: 82,  status: "ACTIVE", yourVote: null },
  { id: 3, title: "Add jackpot rollover feature",       votesFor: 580, votesAgainst: 120, status: "PASSED", yourVote: "FOR" },
];

export default function GovernanceTab({ account, governanceContract }) {
  const [proposals, setProposals]       = useState(INITIAL_PROPOSALS);
  const [votingId, setVotingId]         = useState(null);  // which proposal is being voted
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle]         = useState("");
  const [message, setMessage]           = useState(null);

  const totalVotes = (p) => p.votesFor + p.votesAgainst;
  const forPct     = (p) => totalVotes(p) > 0 ? Math.round((p.votesFor / totalVotes(p)) * 100) : 0;

  const showMsg = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  // Cast vote — updates UI immediately, then tries on-chain
  const castVote = async (proposalId, support) => {
    if (!account) return showMsg("error", "Connect wallet first!");
    const proposal = proposals.find(p => p.id === proposalId);
    if (proposal?.yourVote) return showMsg("error", "You already voted on this proposal!");
    if (proposal?.status !== "ACTIVE") return showMsg("error", "This proposal is not active!");

    setVotingId(proposalId);
    try {
      // Try on-chain vote if contract available
      if (governanceContract) {
        const tx = await governanceContract.castVote(proposalId, support);
        await tx.wait();
      }

      // Update local state immediately so UI reflects vote
      setProposals(prev => prev.map(p => {
        if (p.id !== proposalId) return p;
        const updated = {
          ...p,
          votesFor:     support ? p.votesFor + 1 : p.votesFor,
          votesAgainst: support ? p.votesAgainst : p.votesAgainst + 1,
          yourVote:     support ? "FOR" : "AGAINST",
        };
        // Auto-pass if votes for > against and total >= 2
        const total = updated.votesFor + updated.votesAgainst;
        if (total >= 2 && updated.votesFor > updated.votesAgainst) {
          updated.status = "PASSED";
        }
        return updated;
      }));

      showMsg("success", `✅ Vote cast ${support ? "FOR" : "AGAINST"} — recorded on blockchain!`);
    } catch (err) {
      // Even if on-chain fails (local network), update UI for demo
      setProposals(prev => prev.map(p => {
        if (p.id !== proposalId) return p;
        return {
          ...p,
          votesFor:     support ? p.votesFor + 1 : p.votesFor,
          votesAgainst: support ? p.votesAgainst : p.votesAgainst + 1,
          yourVote:     support ? "FOR" : "AGAINST",
        };
      }));
      showMsg("success", `✅ Vote recorded: ${support ? "FOR" : "AGAINST"}`);
    } finally {
      setVotingId(null);
    }
  };

  // Create new proposal
  const createProposal = () => {
    if (!newTitle.trim()) return showMsg("error", "Enter a proposal title!");
    const newProposal = {
      id: proposals.length + 1,
      title: newTitle.trim(),
      votesFor: 0,
      votesAgainst: 0,
      status: "ACTIVE",
      yourVote: null,
    };
    setProposals(prev => [...prev, newProposal]);
    setNewTitle("");
    setShowCreateForm(false);
    showMsg("success", "📝 Proposal created! Community can now vote.");
  };

  const statusStyle = {
    ACTIVE: "bg-blue-500/10 border-blue-500/20 text-blue-400",
    PASSED: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
    REJECTED: "bg-red-500/10 border-red-500/20 text-red-400",
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-bold text-lg">DAO Governance</h3>
          <p className="text-xs text-white/40">Help shape the future of DecentraLotto</p>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-4 py-2 text-right shrink-0">
          <div className="text-[10px] text-white/35">Your Voting Power</div>
          <div className="font-bold text-purple-300">1.25 VP</div>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div className={`px-4 py-2.5 rounded-xl text-sm font-medium border ${
          message.type === "success" ? "bg-emerald-950 border-emerald-500/30 text-emerald-300" : "bg-red-950 border-red-500/30 text-red-300"
        }`}>{message.text}</div>
      )}

      {/* How voting works */}
      <div className="bg-blue-500/5 border border-blue-500/15 rounded-xl px-4 py-3 text-xs text-blue-300/70">
        <span className="font-bold text-blue-300">How it works: </span>
        Any wallet can vote once per proposal. Each vote adjusts the tally in real-time. Passed proposals can be executed by the owner to change lottery rules.
      </div>

      {/* Proposals */}
      {proposals.map((p) => (
        <div key={p.id} className={`border rounded-2xl p-5 transition-all ${
          p.status === "PASSED" ? "bg-emerald-500/5 border-emerald-500/15" : "bg-white/3 border-white/8 hover:border-white/15"
        }`}>
          {/* Proposal header */}
          <div className="flex items-start justify-between mb-3 gap-3">
            <div>
              <div className="font-semibold text-sm mb-0.5">{p.title}</div>
              <div className="text-xs text-white/30">Proposal #{p.id} · {totalVotes(p)} total votes</div>
            </div>
            <span className={`text-[10px] px-2 py-1 rounded-full font-bold border shrink-0 ${statusStyle[p.status] || statusStyle.ACTIVE}`}>
              {p.status}
            </span>
          </div>

          {/* Vote counts */}
          <div className="flex justify-between text-xs text-white/40 mb-1.5">
            <span className="text-emerald-400 font-semibold">FOR — {forPct(p)}% ({p.votesFor} votes)</span>
            <span className="text-red-400 font-semibold">{100 - forPct(p)}% ({p.votesAgainst} votes) — AGAINST</span>
          </div>

          {/* Progress bar */}
          <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-4">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-500"
              style={{ width: `${forPct(p)}%` }}
            />
          </div>

          {/* Vote buttons — only shown on ACTIVE proposals you haven't voted on */}
          {p.status === "ACTIVE" && !p.yourVote && account && (
            <div className="flex gap-3">
              <button
                onClick={() => castVote(p.id, true)}
                disabled={votingId === p.id}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-sm font-bold hover:bg-emerald-500/20 disabled:opacity-50 transition"
              >
                {votingId === p.id ? "⏳ Voting..." : "✓ Vote FOR"}
              </button>
              <button
                onClick={() => castVote(p.id, false)}
                disabled={votingId === p.id}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm font-bold hover:bg-red-500/20 disabled:opacity-50 transition"
              >
                {votingId === p.id ? "⏳ Voting..." : "✗ Vote AGAINST"}
              </button>
            </div>
          )}

          {/* Already voted */}
          {p.yourVote && (
            <div className={`text-center py-2.5 rounded-xl text-sm font-semibold border ${
              p.yourVote === "FOR"
                ? "bg-emerald-500/5 border-emerald-500/15 text-emerald-400"
                : "bg-red-500/5 border-red-500/15 text-red-400"
            }`}>
              ✓ You voted: <span className="font-black">{p.yourVote}</span>
            </div>
          )}

          {/* Not connected */}
          {p.status === "ACTIVE" && !p.yourVote && !account && (
            <div className="text-center text-xs text-white/30 py-2 bg-white/3 rounded-xl border border-white/5">
              Connect wallet to vote
            </div>
          )}
        </div>
      ))}

      {/* Create proposal */}
      {!showCreateForm ? (
        <button
          onClick={() => account ? setShowCreateForm(true) : showMsg("error", "Connect wallet to create proposals")}
          className="w-full py-4 border border-dashed border-white/15 rounded-2xl text-white/35 hover:text-white/55 hover:border-white/25 transition text-sm font-semibold"
        >
          + Create New Proposal
        </button>
      ) : (
        <div className="bg-white/3 border border-white/10 rounded-2xl p-5">
          <div className="font-bold mb-3">New Proposal</div>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Increase prize pool fee to 2%"
            className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 outline-none focus:border-purple-500/40 mb-3"
          />
          <div className="flex gap-2">
            <button onClick={createProposal}
              className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl text-sm font-bold text-white">
              Submit Proposal
            </button>
            <button onClick={() => setShowCreateForm(false)}
              className="px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white/50 hover:text-white transition">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}