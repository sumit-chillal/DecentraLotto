export default function TicketsTab({ myTickets, currentRound, account, shortAddr }) {
  if (!account) return (
    <div className="text-center py-20 text-white/30">
      <div className="text-5xl mb-4">🔗</div>
      <div className="text-lg font-semibold mb-2">Connect your wallet</div>
      <div className="text-sm">to see your NFT lottery tickets</div>
    </div>
  );

  if (myTickets.length === 0) return (
    <div className="text-center py-20 text-white/30">
      <div className="text-5xl mb-4">🎫</div>
      <div className="text-lg font-semibold mb-2">No tickets yet</div>
      <div className="text-sm">Buy a ticket from the Play tab to participate</div>
    </div>
  );

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-lg">My NFT Tickets</h3>
          <p className="text-xs text-white/40">Each ticket is an ERC-721 token in your wallet</p>
        </div>
        <span className="bg-purple-500/15 border border-purple-500/20 text-purple-300 text-xs font-bold px-3 py-1.5 rounded-full">
          {myTickets.length} ticket{myTickets.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {myTickets.map((id) => (
          <div key={id} className="relative bg-gradient-to-br from-purple-900/30 to-pink-900/20 border border-purple-500/20 rounded-2xl p-5 overflow-hidden group hover:border-purple-400/40 hover:scale-[1.03] transition-all cursor-pointer">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl" />
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <span className="text-2xl">🎫</span>
                <span className="text-xs bg-purple-500/20 border border-purple-500/30 text-purple-300 px-2 py-1 rounded-full font-bold">NFT</span>
              </div>
              <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-pink-300 mb-1">#{id}</div>
              <div className="text-xs text-white/40 mb-3">Ticket ID</div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-white/35">Round</span>
                  <span className="text-purple-300 font-semibold">#{currentRound}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/35">Owner</span>
                  <span className="font-mono text-white/55">{shortAddr(account)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/35">Standard</span>
                  <span className="text-pink-300 font-semibold">ERC-721</span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-[10px] text-white/30">Active · Transferable</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}