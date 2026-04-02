import { CONTRACT_ADDRESSES } from "../../contracts";

const TX_TYPE_COLOR = {
  entry:   "text-purple-300 bg-purple-500/10 border-purple-500/20",
  winner:  "text-amber-300  bg-amber-500/10  border-amber-500/20",
  round:   "text-blue-300   bg-blue-500/10   border-blue-500/20",
  pending: "text-yellow-300 bg-yellow-500/10 border-yellow-500/20",
  system:  "text-white/50   bg-white/5       border-white/10",
};

export default function FairnessTab({ txFeed, shortAddr }) {
  return (
    <div className="space-y-4">

      {/* VRF panel */}
      <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-xl">🔐</div>
          <div>
            <h3 className="font-bold">Fairness (Chainlink VRF)</h3>
            <p className="text-xs text-white/40">Verifiable random function — cryptographically provable</p>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          {[
            { label: "Randomness Source", value: "Chainlink VRF v2",       note: "External oracle — cannot be manipulated by anyone",  color: "text-emerald-400" },
            { label: "Request ID",        value: "0xabc123...def456",       note: "Unique ID sent to Chainlink when draw is triggered",  color: "text-blue-300" },
            { label: "Random Number",     value: "83920123847561...",        note: "The cryptographic random number returned by Chainlink", color: "text-purple-300" },
            { label: "Winner Tx",         value: "0x9f3...2266abc",          note: "Transaction hash where ETH was transferred to winner", color: "text-pink-300" },
            { label: "Block Number",      value: "18924501",                 note: "Block where the draw occurred — publicly auditable",  color: "text-white/60" },
          ].map(item => (
            <div key={item.label} className="bg-black/20 rounded-xl p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-white/35">{item.label}</span>
                <span className={`text-xs font-mono font-bold ${item.color}`}>{item.value}</span>
              </div>
              <div className="text-[10px] text-white/20 italic">{item.note}</div>
            </div>
          ))}
        </div>

        <button onClick={() => window.open(`https://amoy.polygonscan.com/address/${CONTRACT_ADDRESSES.lottery}`, "_blank")}
          className="w-full flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 py-3 rounded-xl text-sm font-semibold transition">
          🔍 Verify on Polygonscan ↗
        </button>
        <div className="text-[10px] text-white/20 text-center mt-1.5">
          ⚠️ Opens after deploying to Polygon Amoy testnet — not available on local Hardhat
        </div>
      </div>

      {/* RAW TRANSACTION FEED — this is the key transparency feature */}
      <div className="bg-white/3 border border-white/8 rounded-2xl p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center text-xl">📡</div>
          <div>
            <h3 className="font-bold">Live Transaction Feed</h3>
            <p className="text-xs text-white/40">Every blockchain call — full on-chain transparency</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-white/30">Live</span>
          </div>
        </div>

        {txFeed.length === 0 ? (
          <div className="text-center py-8 text-white/25 text-sm">No transactions yet. Buy a ticket to see live data!</div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {txFeed.map((tx) => (
              <div key={tx.id} className={`border rounded-xl p-3 ${TX_TYPE_COLOR[tx.type] || TX_TYPE_COLOR.system}`}>
                {/* Method name — like what Hardhat shows */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold font-mono bg-black/20 px-2 py-0.5 rounded-lg">
                      {tx.method || "eth_call"}
                    </span>
                    {tx.type === "pending" && (
                      <span className="text-[9px] bg-yellow-500/20 text-yellow-300 px-1.5 py-0.5 rounded-full">PENDING</span>
                    )}
                  </div>
                  <span className="text-[9px] text-white/25">{tx.time}</span>
                </div>

                {/* Details */}
                <div className="text-[11px] text-white/60 mb-2">{tx.details}</div>

                {/* From / To */}
                <div className="grid grid-cols-2 gap-2">
                  {tx.from && (
                    <div className="bg-black/20 rounded-lg px-2 py-1.5">
                      <div className="text-[9px] text-white/25 mb-0.5">From</div>
                      <div className="text-[10px] font-mono text-white/55">{shortAddr(tx.from)}</div>
                    </div>
                  )}
                  {tx.to && (
                    <div className="bg-black/20 rounded-lg px-2 py-1.5">
                      <div className="text-[9px] text-white/25 mb-0.5">To (Contract)</div>
                      <div className="text-[10px] font-mono text-white/55">{shortAddr(tx.to)}</div>
                    </div>
                  )}
                </div>

                {/* Tx hash */}
                {tx.hash && (
                  <div className="mt-2 flex items-center justify-between bg-black/20 rounded-lg px-2 py-1.5">
                    <div>
                      <div className="text-[9px] text-white/25 mb-0.5">Transaction Hash</div>
                      <div className="text-[10px] font-mono text-white/40">{tx.hash.slice(0, 20)}...</div>
                    </div>
                    <button onClick={() => navigator.clipboard.writeText(tx.hash)}
                      className="text-white/20 hover:text-white/50 transition text-xs ml-2">⎘</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Smart Contract Addresses */}
      <div className="bg-white/3 border border-white/8 rounded-2xl p-5">
        <h3 className="font-bold mb-1">Smart Contract Addresses</h3>
        <p className="text-xs text-white/35 mb-4">
          Published on-chain so anyone can independently audit the code. Paste these into Polygonscan to verify every transaction.
        </p>
        <div className="space-y-3">
          {[
            { name: "🎯 Lottery Contract",    addr: CONTRACT_ADDRESSES.lottery,      note: "Handles entries, winner selection, prize distribution" },
            { name: "🎫 NFT Ticket Contract", addr: CONTRACT_ADDRESSES.lotteryTicket, note: "ERC-721 — mints NFT to every player who enters" },
            { name: "🗳️ Governance Contract", addr: CONTRACT_ADDRESSES.governance,   note: "DAO voting — community controls lottery rules" },
          ].map((c) => (
            <div key={c.name} className="bg-black/20 rounded-xl p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold">{c.name}</span>
                <button onClick={() => navigator.clipboard.writeText(c.addr)}
                  className="text-white/20 hover:text-white/50 transition text-xs">⎘</button>
              </div>
              <div className="text-[10px] font-mono text-purple-300 break-all mb-1">{c.addr}</div>
              <div className="text-[10px] text-white/25 italic">{c.note}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Security features */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: "🛡️", title: "Reentrancy Guard",  desc: "Prevents recursive drain attacks (the DAO hack pattern)" },
          { icon: "🤖", title: "Anti-Bot (Max 5)",   desc: "Per-wallet entry limit enforced by smart contract" },
          { icon: "⏸️", title: "Emergency Pause",    desc: "Circuit breaker — owner can freeze entries instantly" },
          { icon: "🔑", title: "Access Control",     desc: "Only owner picks winner, only lottery mints NFTs" },
        ].map((f) => (
          <div key={f.title} className="bg-white/3 border border-white/6 rounded-xl p-3 hover:border-white/12 transition">
            <div className="text-xl mb-1.5">{f.icon}</div>
            <div className="font-semibold text-sm mb-1">{f.title}</div>
            <div className="text-[11px] text-white/35 leading-relaxed">{f.desc}</div>
          </div>
        ))}
      </div>

    </div>
  );
}