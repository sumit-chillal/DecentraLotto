import { useState, useEffect, useCallback, useRef } from "react";
import { ethers } from "ethers";
import Navbar from "./components/Navbar";
import AdminDashboard from "./components/admin/AdminDashboard";
import PlayerDashboard from "./components/PlayerDashboard";
import NotificationPanel from "./components/NotificationPanel";
import { useNotifications } from "./components/useNotifications";
import { CONTRACT_ADDRESSES, LOTTERY_ABI, TICKET_ABI, GOVERNANCE_ABI } from "./contracts";

const ADMIN_ADDRESS = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";

export default function App() {
  // Wallet
  const [account, setAccount]               = useState(null);
  const [lotteryContract, setLotteryContract] = useState(null);
  const [ticketContract, setTicketContract]   = useState(null);
  const [governanceContract, setGovernanceContract] = useState(null);
  const [isAdmin, setIsAdmin]               = useState(false);

  // Lottery state
  const [lotteryState, setLotteryState]     = useState("WAITING");
  const [currentRound, setCurrentRound]     = useState(1);
  const [prizePool, setPrizePool]           = useState("0");
  const [ticketPrice, setTicketPrice]       = useState("0.01");
  const [players, setPlayers]               = useState([]);
  const [winners, setWinners]               = useState([]);
  const [myTickets, setMyTickets]           = useState([]);
  const [myEntries, setMyEntries]           = useState(0);
  const [totalTickets, setTotalTickets]     = useState(0);
  const [myBalance, setMyBalance]           = useState("0");

  // UI
  const [loading, setLoading]               = useState(false);
  const [txMessage, setTxMessage]           = useState(null);
  const [network, setNetwork]               = useState("Hardhat Local");
  const [activeTab, setActiveTab]           = useState("play");
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  // Activity + TX feeds
  const [activities, setActivities] = useState([
    { id: 1, text: "Lottery system initialized", time: "just now", type: "system" },
  ]);
  const [rpcFeed, setRpcFeed] = useState([
    { id: 1, method: "eth_blockNumber", type: "rpc", details: "Chain connected", result: "0x1", time: "just now" },
  ]);
  const [txFeed, setTxFeed] = useState([
    { id: 1, method: "System", type: "system", details: "Contracts deployed and ready", from: ADMIN_ADDRESS, to: CONTRACT_ADDRESSES.lottery, hash: "", time: "just now" },
  ]);

  const providerRef = useRef(null);
  const pollRef     = useRef(null);

  // ── Notification system ────────────────────────────────────────
  const {
    notifications, unreadCount,
    addDrawResult, addGameStarted, addSystemNotif,
    markAllRead, clearAll,
  } = useNotifications(account);

  // ── RPC interceptor ────────────────────────────────────────────
  useEffect(() => {
    if (!window.ethereum || window.ethereum._intercepted) return;
    const orig = window.ethereum.request.bind(window.ethereum);
    window.ethereum._intercepted = true;
    window.ethereum.request = async (args) => {
      const result = await orig(args);
      const skip = ["eth_accounts","eth_requestAccounts","wallet_requestPermissions"];
      if (!skip.includes(args?.method)) {
        addRpc({ method: args.method, type: "rpc", details: formatRpcDetail(args.method, args, result), result: String(result || "").slice(0, 60) });
      }
      return result;
    };
  }, []);

  const formatRpcDetail = (m, args, r) => {
    if (m === "eth_blockNumber") return `Current block: ${parseInt(r, 16) || r}`;
    if (m === "eth_chainId")     return `Chain ID: ${parseInt(r, 16) || r}`;
    if (m === "eth_getLogs")     return `Scanning event logs`;
    if (m === "eth_call")        return `Contract call · ${args?.params?.[0]?.to?.slice(0, 10) || ""}...`;
    if (m === "eth_sendRawTransaction") return "Signed tx broadcast";
    return m;
  };

  // Simulated block polling
  useEffect(() => {
    let n = 1;
    pollRef.current = setInterval(() => {
      n++;
      if (n % 4 === 0) addRpc({ method: "eth_blockNumber", type: "rpc", details: `Block ${n} mined`, result: `0x${n.toString(16)}` });
      if (n % 6 === 0) addRpc({ method: "eth_getLogs",     type: "rpc", details: "Scanning for LotteryEntered events", result: "[]" });
      if (n % 3 === 0) addRpc({ method: "eth_call",        type: "rpc", details: "Contract call: Lottery#getCurrentPlayers", result: "0x..." });
    }, 3000);
    return () => clearInterval(pollRef.current);
  }, []);

  // ── Connect Wallet ─────────────────────────────────────────────
  const connectWallet = async () => {
    if (!window.ethereum) return showMessage("error", "MetaMask not found!");
    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const _signer  = await provider.getSigner();
      const _account = await _signer.getAddress();

      const _lottery = new ethers.Contract(CONTRACT_ADDRESSES.lottery,       LOTTERY_ABI,    _signer);
      const _ticket  = new ethers.Contract(CONTRACT_ADDRESSES.lotteryTicket,  TICKET_ABI,     _signer);
      const _gov     = new ethers.Contract(CONTRACT_ADDRESSES.governance,     GOVERNANCE_ABI, _signer);

      providerRef.current = provider;
      setAccount(_account);
      setLotteryContract(_lottery);
      setTicketContract(_ticket);
      setGovernanceContract(_gov);
      setIsAdmin(_account.toLowerCase() === ADMIN_ADDRESS);

      // Check if this wallet has unread notifications (won/lost a draw)
      const stored = localStorage.getItem("decentralotto_notifications");
      if (stored) {
        const notifs = JSON.parse(stored);
        const myUnread = notifs.filter(n =>
          !n.read && n.type === "draw_result" &&
          (n.winner?.toLowerCase() === _account.toLowerCase() ||
           n.participants?.map(p => p.toLowerCase()).includes(_account.toLowerCase()))
        );
        if (myUnread.length > 0) {
          showMessage("success", `🔔 You have ${myUnread.length} new draw result${myUnread.length > 1 ? "s" : ""}! Check notifications.`);
        }
      }

      addRpc({ method: "eth_requestAccounts", type: "wallet", details: `Wallet: ${_account.slice(0, 10)}...`, result: "connected" });
      addActivity(`${shortAddr(_account)} connected wallet`, "system");
      showMessage("success", `🔗 Connected: ${shortAddr(_account)}`);
    } catch (err) {
      showMessage("error", "Connection failed: " + (err.message || ""));
    }
  };

  const disconnectWallet = () => {
    setAccount(null); setLotteryContract(null); setTicketContract(null);
    setGovernanceContract(null); setIsAdmin(false);
    setMyTickets([]); setMyEntries(0);
  };

  // MetaMask account switch listener
  useEffect(() => {
    if (!window.ethereum) return;
    const onChange = (accounts) => {
      if (accounts.length === 0) disconnectWallet();
      else if (accounts[0].toLowerCase() !== account?.toLowerCase()) connectWallet();
    };
    window.ethereum.on("accountsChanged", onChange);
    return () => window.ethereum.removeListener("accountsChanged", onChange);
  }, [account]);

  // ── Load Data ──────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    if (!lotteryContract || !account) return;
    try {
      const [state, round, pool, price, playerList, winnerList, entries] = await Promise.all([
        lotteryContract.getLotteryState(),
        lotteryContract.currentRound(),
        lotteryContract.getCurrentPrizePool(),
        lotteryContract.ticketPrice(),
        lotteryContract.getCurrentPlayers(),
        lotteryContract.getAllWinners(),
        lotteryContract.getPlayerEntries(account),
      ]);
      setLotteryState(state);
      setCurrentRound(Number(round));
      setPrizePool(ethers.formatEther(pool));
      setTicketPrice(ethers.formatEther(price));
      setPlayers(playerList);
      setWinners(winnerList);
      setMyEntries(Number(entries));
      if (ticketContract) {
        const tickets = await ticketContract.getPlayerTickets(account);
        setMyTickets(tickets.map(t => Number(t)));
        const total = await ticketContract.totalTickets();
        setTotalTickets(Number(total));
      }
      if (providerRef.current) {
        const bal = await providerRef.current.getBalance(account);
        setMyBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
      }
    } catch (err) { console.error("Load error:", err); }
  }, [lotteryContract, ticketContract, account]);

  useEffect(() => { if (lotteryContract) loadData(); }, [lotteryContract, loadData]);

  // Refresh balance every 5s
  useEffect(() => {
    if (!account || !providerRef.current) return;
    const t = setInterval(async () => {
      try {
        const bal = await providerRef.current.getBalance(account);
        setMyBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
      } catch {}
    }, 5000);
    return () => clearInterval(t);
  }, [account]);

  // ── Contract event listeners ───────────────────────────────────
  useEffect(() => {
    if (!lotteryContract) return;

    const onEntered = (player, roundId, ticketId, amount, event) => {
      const hash = event?.log?.transactionHash || "";
      addTx({ type: "entry", method: "LotteryTicket#mintTicket", details: `Ticket #${Number(ticketId)} minted · Round #${Number(roundId)} · ${ethers.formatEther(amount)} ETH`, from: player, to: CONTRACT_ADDRESSES.lotteryTicket, hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx", details: `Contract call: LotteryTicket#mintTicket\n  From: ${player}\n  To:   ${CONTRACT_ADDRESSES.lotteryTicket}`, result: hash.slice(0, 20) });
      addActivity(`${shortAddr(player)} bought Ticket #${Number(ticketId)}`, "buy");
      loadData();
    };

    const onWinner = (winner, roundId, prize, ticketId, event) => {
      const hash     = event?.log?.transactionHash || "";
      const prizeEth = ethers.formatEther(prize);
      const rnd      = Number(roundId);

      addTx({ type: "winner", method: "Lottery#pickWinner", details: `Winner: ${shortAddr(winner)} · Ticket #${Number(ticketId)} · Prize: ${prizeEth} ETH`, from: CONTRACT_ADDRESSES.lottery, to: winner, hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx", details: `Contract call: Lottery#pickWinner\n  Winner: ${winner}\n  Prize:  ${prizeEth} ETH transferred`, result: hash.slice(0, 20) });
      addActivity(`🏆 ${shortAddr(winner)} won ${prizeEth} ETH! Round #${rnd}`, "win");

      // ── Save draw result to localStorage ──────────────────────
      // This persists so ANY player who connects later can see if they won/lost
      addDrawResult({
        winner,
        prize:        prizeEth,
        round:        rnd,
        ticketId:     Number(ticketId),
        txHash:       hash,
        participants: players, // all addresses that were in this round
      });

      loadData();
    };

    const onRound = (roundId) => {
      addRpc({ method: "eth_getLogs", type: "rpc", details: `Event: RoundStarted · Round #${Number(roundId)}`, result: "1 log" });
      addActivity(`Round #${Number(roundId)} started`, "round");
      addGameStarted(Number(roundId));
      loadData();
    };

    lotteryContract.on("LotteryEntered", onEntered);
    lotteryContract.on("WinnerPicked",   onWinner);
    lotteryContract.on("RoundStarted",   onRound);
    return () => {
      lotteryContract.off("LotteryEntered", onEntered);
      lotteryContract.off("WinnerPicked",   onWinner);
      lotteryContract.off("RoundStarted",   onRound);
    };
  }, [lotteryContract, account, players]);

  // ── Admin: Start Game ──────────────────────────────────────────
  const startGame = async () => {
    if (!lotteryContract) return;
    try {
      setLoading(true);
      const tx = await lotteryContract.startGame();
      addTx({ type: "admin", method: "Lottery#startGame", details: "Admin started the lottery — players can now enter", from: account, to: CONTRACT_ADDRESSES.lottery, hash: tx.hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx", details: `Contract call: Lottery#startGame\n  From: ${account}\n  To:   ${CONTRACT_ADDRESSES.lottery}`, result: tx.hash.slice(0, 20) });
      await tx.wait();
      showMessage("success", "🎰 Game started! Players can now buy tickets.");
      await loadData();
    } catch (err) { showMessage("error", err.reason || "Failed to start game!"); }
    finally { setLoading(false); }
  };

  // ── Player: Enter Lottery ──────────────────────────────────────
  const enterLottery = async () => {
    if (!lotteryContract) return showMessage("error", "Connect wallet first!");
    if (isAdmin) return showMessage("error", "Admin cannot participate!");
    try {
      setLoading(true);
      const price = await lotteryContract.ticketPrice();
      const tx    = await lotteryContract.enterLottery({ value: price });
      addTx({ type: "pending", method: "LotteryTicket#mintTicket", details: "Pending — minting NFT ticket...", from: account, to: CONTRACT_ADDRESSES.lotteryTicket, hash: tx.hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx", details: `Contract call: Lottery#enterLottery\n  From: ${account}\n  Value: ${ethers.formatEther(price)} ETH`, result: tx.hash.slice(0, 20) });
      showMessage("success", "⏳ Minting your NFT ticket...");
      await tx.wait();
      showMessage("success", "🎟️ Ticket minted! You're in the draw!");
      await loadData();
    } catch (err) { showMessage("error", err.reason || "Transaction failed!"); }
    finally { setLoading(false); }
  };

  // ── Admin: Pick Winner ─────────────────────────────────────────
  const pickWinner = async () => {
    if (!lotteryContract) return;
    try {
      setLoading(true);
      const tx = await lotteryContract.pickWinner();
      addTx({ type: "pending", method: "Lottery#pickWinner", details: "Drawing winner...", from: account, to: CONTRACT_ADDRESSES.lottery, hash: tx.hash });
      await tx.wait();
      showMessage("success", "🏆 Winner picked! Notification saved for players.");
      await loadData();
    } catch (err) { showMessage("error", err.reason || "Failed!"); }
    finally { setLoading(false); }
  };

  // ── Admin: Rollover ────────────────────────────────────────────
  const rolloverRound = async () => {
    if (!lotteryContract) return;
    try {
      setLoading(true);
      const tx = await lotteryContract.rolloverRound();
      await tx.wait();
      showMessage("success", "🔄 Prize rolled to next round!");
      await loadData();
    } catch (err) { showMessage("error", err.reason || "Failed!"); }
    finally { setLoading(false); }
  };

  // ── Helpers ────────────────────────────────────────────────────
  const showMessage = (type, text) => {
    setTxMessage({ type, text });
    setTimeout(() => setTxMessage(null), 5000);
  };
  const addActivity = (text, type) => setActivities(p => [{ id: Date.now(), text, time: "just now", type }, ...p.slice(0, 14)]);
  const addTx       = (tx)         => setTxFeed(p => [{ id: Date.now(), time: "just now", ...tx }, ...p.slice(0, 29)]);
  const addRpc      = (rpc)        => setRpcFeed(p => [{ id: Date.now(), time: "just now", ...rpc }, ...p.slice(0, 49)]);
  const shortAddr   = (addr)       => addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";

  const shared = {
    account, lotteryContract, ticketContract, governanceContract,
    lotteryState, currentRound, prizePool, ticketPrice,
    players, winners, myTickets, myEntries, totalTickets, myBalance,
    loading, network, setNetwork, activeTab, setActiveTab,
    activities, txFeed, rpcFeed, isAdmin, shortAddr,
  };

  return (
    <div className="min-h-screen bg-[#080b14] text-white" style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      {/* Ambient glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-pink-600/8 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-indigo-600/8 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Notification panel — slides in from right */}
        {showNotifPanel && (
          <NotificationPanel
            account={account}
            notifications={notifications}
            onClose={() => setShowNotifPanel(false)}
            onMarkAllRead={markAllRead}
            shortAddr={shortAddr}
          />
        )}

        {/* Shared Navbar with bell */}
        <Navbar
          account={account}
          onConnect={connectWallet}
          onDisconnect={disconnectWallet}
          network={network}
          setNetwork={setNetwork}
          shortAddr={shortAddr}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          unreadCount={unreadCount}
          onOpenNotifications={() => { setShowNotifPanel(true); markAllRead(); }}
          isAdmin={isAdmin}
          myBalance={myBalance}
        />

        {/* Toast */}
        {txMessage && (
          <div className={`fixed top-20 right-4 z-50 px-5 py-3 rounded-xl text-sm font-semibold shadow-2xl border ${
            txMessage.type === "success" ? "bg-emerald-950 border-emerald-500/40 text-emerald-300" : "bg-red-950 border-red-500/40 text-red-300"
          }`}>{txMessage.text}</div>
        )}

        {/* Route: Admin vs Player */}
        {isAdmin ? (
          <AdminDashboard
            {...shared}
            onStartGame={startGame}
            onPickWinner={pickWinner}
            onRollover={rolloverRound}
            onConnect={connectWallet}
            onDisconnect={disconnectWallet}
          />
        ) : (
          <PlayerDashboard
            {...shared}
            onEnter={enterLottery}
            onConnect={connectWallet}
            onDisconnect={disconnectWallet}
          />
        )}
      </div>
    </div>
  );
}