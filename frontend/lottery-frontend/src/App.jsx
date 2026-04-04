import { useState, useEffect, useCallback, useRef } from "react";
import { ethers } from "ethers";
import Navbar from "./components/Navbar";
import AdminDashboard from "./components/admin/AdminDashboard";
import PlayerDashboard from "./components/PlayerDashboard";
import { useNotifications } from "./components/useNotifications";
import { CONTRACT_ADDRESSES, LOTTERY_ABI, TICKET_ABI, GOVERNANCE_ABI } from "./contracts";

const ADMIN_ADDRESS = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";
const POLL_INTERVAL = 3000;

export default function App() {
  // Wallet
  const [account, setAccount]                       = useState(null);
  const [lotteryContract, setLotteryContract]       = useState(null);
  const [ticketContract, setTicketContract]         = useState(null);
  const [governanceContract, setGovernanceContract] = useState(null);
  const [isAdmin, setIsAdmin]                       = useState(false);

  // Lottery — single source of truth from contract
  const [lotteryState, setLotteryState] = useState("WAITING");
  const [currentRound, setCurrentRound] = useState(1);
  const [prizePool, setPrizePool]       = useState("0");
  const [ticketPrice, setTicketPrice]   = useState("0.01");
  const [players, setPlayers]           = useState([]);
  const [winners, setWinners]           = useState([]);
  const [myTickets, setMyTickets]       = useState([]);
  const [myEntries, setMyEntries]       = useState(0);
  const [totalTickets, setTotalTickets] = useState(0);
  const [myBalance, setMyBalance]       = useState("0");

  // UI
  const [loading, setLoading]     = useState(false);
  const [txMessage, setTxMessage] = useState(null);
  const [network, setNetwork]     = useState("Hardhat Local");
  const [activeTab, setActiveTab] = useState("play");

  const [activities, setActivities] = useState([
    { id: 1, text: "Lottery system initialized", time: "just now", type: "system" },
  ]);
  const [rpcFeed, setRpcFeed] = useState([
    { id: 1, method: "eth_blockNumber", type: "rpc", details: "Chain connected", result: "0x1", time: "just now" },
  ]);
  const [txFeed, setTxFeed] = useState([
    { id: 1, method: "System", type: "system", details: "Contracts ready", from: ADMIN_ADDRESS, to: CONTRACT_ADDRESSES.lottery, hash: "", time: "just now" },
  ]);

  const providerRef = useRef(null);
  const pollRef     = useRef(null);
  const rpcPollRef  = useRef(null);
  const lotteryRef  = useRef(null);
  const accountRef  = useRef(null);
  const ticketRef   = useRef(null);

  useEffect(() => { lotteryRef.current = lotteryContract; }, [lotteryContract]);
  useEffect(() => { accountRef.current = account;         }, [account]);
  useEffect(() => { ticketRef.current  = ticketContract;  }, [ticketContract]);

  const { notifications, unreadCount, addDrawResult, addGameStarted, addSystemNotif, markAllRead } = useNotifications(account);

  // RPC interceptor
  useEffect(() => {
    if (!window.ethereum || window.ethereum._intercepted) return;
    const orig = window.ethereum.request.bind(window.ethereum);
    window.ethereum._intercepted = true;
    window.ethereum.request = async (args) => {
      const result = await orig(args);
      const skip = ["eth_accounts","eth_requestAccounts","wallet_requestPermissions"];
      if (!skip.includes(args?.method)) {
        addRpc({ method: args.method, type: "rpc", details: fmtRpc(args.method, args, result), result: String(result || "").slice(0, 60) });
      }
      return result;
    };
  }, []);

  const fmtRpc = (m, args, r) => {
    if (m === "eth_blockNumber") return `Current block: ${parseInt(r, 16) || r}`;
    if (m === "eth_chainId")     return `Chain ID: ${parseInt(r, 16) || r}`;
    if (m === "eth_getLogs")     return "Scanning event logs";
    if (m === "eth_call")        return `Contract call · ${args?.params?.[0]?.to?.slice(0, 10) || ""}...`;
    if (m === "eth_sendRawTransaction") return "Signed tx broadcast";
    return m;
  };

  useEffect(() => {
    let n = 1;
    rpcPollRef.current = setInterval(() => {
      n++;
      if (n % 4 === 0) addRpc({ method: "eth_blockNumber", type: "rpc", details: `Block ${n} mined`, result: `0x${n.toString(16)}` });
      if (n % 6 === 0) addRpc({ method: "eth_getLogs",     type: "rpc", details: "Scanning LotteryEntered events", result: "[]" });
      if (n % 3 === 0) addRpc({ method: "eth_call",        type: "rpc", details: "Contract call: Lottery#getLotteryState", result: "0x..." });
    }, 3000);
    return () => clearInterval(rpcPollRef.current);
  }, []);

  // ── Core state fetch ─────────────────────────────────────────
  // Always reads fresh from contract — no stale state
  const fetchContractState = useCallback(async (contract, acc, tContract) => {
    if (!contract || !acc) return;
    try {
      const [state, round, pool, price, playerList, winnerList, entries] = await Promise.all([
        contract.getLotteryState(),
        contract.currentRound(),
        contract.getCurrentPrizePool(),
        contract.ticketPrice(),
        contract.getCurrentPlayers(),
        contract.getAllWinners(),
        contract.getPlayerEntries(acc),
      ]);
      setLotteryState(state);
      setCurrentRound(Number(round));
      setPrizePool(ethers.formatEther(pool));
      setTicketPrice(ethers.formatEther(price));
      setPlayers(playerList);
      setWinners(winnerList);
      setMyEntries(Number(entries));

      if (tContract) {
        const tickets = await tContract.getPlayerTickets(acc);
        setMyTickets(tickets.map(t => Number(t)));
        const total = await tContract.totalTickets();
        setTotalTickets(Number(total));
      }
      if (providerRef.current) {
        const bal = await providerRef.current.getBalance(acc);
        setMyBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
      }
    } catch (err) { console.error("fetchContractState:", err); }
  }, []);

  // Poll every 3s — both dashboards always see live state
  useEffect(() => {
    if (!lotteryContract || !account) return;
    fetchContractState(lotteryContract, account, ticketContract); // immediate
    pollRef.current = setInterval(() => {
      fetchContractState(lotteryRef.current, accountRef.current, ticketRef.current);
    }, POLL_INTERVAL);
    return () => clearInterval(pollRef.current);
  }, [lotteryContract, account, ticketContract]);

  // Balance refresh
  useEffect(() => {
    if (!account || !providerRef.current) return;
    const t = setInterval(async () => {
      try { const b = await providerRef.current.getBalance(account); setMyBalance(parseFloat(ethers.formatEther(b)).toFixed(4)); } catch {}
    }, 5000);
    return () => clearInterval(t);
  }, [account]);

  // Contract event listeners — instant updates
  useEffect(() => {
    if (!lotteryContract) return;

    const onEntered = (player, roundId, ticketId, amount, event) => {
      const hash = event?.log?.transactionHash || "";
      addTx({ type: "entry", method: "LotteryTicket#mintTicket",
        details: `Ticket #${Number(ticketId)} minted · Round #${Number(roundId)} · ${ethers.formatEther(amount)} ETH`,
        from: player, to: CONTRACT_ADDRESSES.lotteryTicket, hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx",
        details: `Contract call: LotteryTicket#mintTicket\n  From: ${player}\n  To:   ${CONTRACT_ADDRESSES.lotteryTicket}`,
        result: hash.slice(0, 20) });
      addActivity(`${shortAddr(player)} bought Ticket #${Number(ticketId)}`, "buy");
      fetchContractState(lotteryRef.current, accountRef.current, ticketRef.current);
    };

    const onWinner = (winner, roundId, prize, ticketId, event) => {
      const hash = event?.log?.transactionHash || "";
      const prizeEth = ethers.formatEther(prize);
      const rnd = Number(roundId);
      addTx({ type: "winner", method: "Lottery#pickWinner",
        details: `Winner: ${shortAddr(winner)} · Ticket #${Number(ticketId)} · Prize: ${prizeEth} ETH`,
        from: CONTRACT_ADDRESSES.lottery, to: winner, hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx",
        details: `Contract call: Lottery#pickWinner\n  Winner: ${winner}\n  Prize:  ${prizeEth} ETH`,
        result: hash.slice(0, 20) });
      addActivity(`🏆 ${shortAddr(winner)} won ${prizeEth} ETH! Round #${rnd}`, "win");
      localStorage.setItem("decentralotto_last_winner", winner);
      addDrawResult({ winner, prize: prizeEth, round: rnd, ticketId: Number(ticketId), txHash: hash, participants: players });
      fetchContractState(lotteryRef.current, accountRef.current, ticketRef.current);
    };

    const onRound = (roundId, price) => {
      const rnd = Number(roundId);
      addRpc({ method: "eth_getLogs", type: "rpc", details: `Event: RoundStarted · Round #${rnd}`, result: "1 log" });
      addActivity(`Round #${rnd} started`, "round");
      addGameStarted(rnd);
      addSystemNotif(`Round #${rnd} is now open — buy your ticket!`);
      fetchContractState(lotteryRef.current, accountRef.current, ticketRef.current);
    };

    lotteryContract.on("LotteryEntered", onEntered);
    lotteryContract.on("WinnerPicked",   onWinner);
    lotteryContract.on("RoundStarted",   onRound);
    return () => {
      lotteryContract.off("LotteryEntered", onEntered);
      lotteryContract.off("WinnerPicked",   onWinner);
      lotteryContract.off("RoundStarted",   onRound);
    };
  }, [lotteryContract, players]);

  // ── Connect wallet ───────────────────────────────────────────
  const connectWallet = async () => {
    if (!window.ethereum) return showMessage("error", "MetaMask not found!");
    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const _signer  = await provider.getSigner();
      const _account = await _signer.getAddress();
      const _isAdmin = _account.toLowerCase() === ADMIN_ADDRESS;

      const _lottery = new ethers.Contract(CONTRACT_ADDRESSES.lottery,       LOTTERY_ABI,    _signer);
      const _ticket  = new ethers.Contract(CONTRACT_ADDRESSES.lotteryTicket,  TICKET_ABI,     _signer);
      const _gov     = new ethers.Contract(CONTRACT_ADDRESSES.governance,     GOVERNANCE_ABI, _signer);

      providerRef.current = provider;
      setAccount(_account);
      setLotteryContract(_lottery);
      setTicketContract(_ticket);
      setGovernanceContract(_gov);
      setIsAdmin(_isAdmin);
      setActiveTab(_isAdmin ? "overview" : "play");

      showMessage("success", `🔗 Connected: ${shortAddr(_account)}`);
      addActivity(`${shortAddr(_account)} connected wallet`, "system");
      addRpc({ method: "eth_requestAccounts", type: "wallet", details: `Wallet: ${_account.slice(0, 10)}...`, result: "connected" });
    } catch (err) { showMessage("error", "Connection failed: " + (err.message || "")); }
  };

  const disconnectWallet = () => {
    clearInterval(pollRef.current);
    setAccount(null); setLotteryContract(null); setTicketContract(null);
    setGovernanceContract(null); setIsAdmin(false);
    setMyTickets([]); setMyEntries(0); setActiveTab("play");
  };

  useEffect(() => {
    if (!window.ethereum) return;
    const onChange = (accounts) => {
      if (accounts.length === 0) disconnectWallet();
      else if (accounts[0].toLowerCase() !== account?.toLowerCase()) connectWallet();
    };
    window.ethereum.on("accountsChanged", onChange);
    return () => window.ethereum.removeListener("accountsChanged", onChange);
  }, [account]);

  // ── Admin: Start game ────────────────────────────────────────
  const startGame = async () => {
    if (!lotteryContract) return;
    try {
      setLoading(true);
      const tx = await lotteryContract.startGame();
      addTx({ type: "admin", method: "Lottery#startGame", details: "Admin started the lottery", from: account, to: CONTRACT_ADDRESSES.lottery, hash: tx.hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx", details: `Contract call: Lottery#startGame\n  From: ${account}`, result: tx.hash.slice(0, 20) });
      await tx.wait();
      showMessage("success", "🎰 Game started! Players can now buy tickets.");
      addSystemNotif("Game is now OPEN — players can enter!");
      await fetchContractState(lotteryContract, account, ticketContract);
    } catch (err) { showMessage("error", err.reason || "Failed to start game!"); }
    finally { setLoading(false); }
  };

  // ── Admin: Stop game / reset round ──────────────────────────
  const stopGame = async () => {
    if (!lotteryContract) return;
    try {
      setLoading(true);
      const tx = await lotteryContract.stopGame();
      addTx({ type: "admin", method: "Lottery#stopGame", details: "Admin stopped game — players refunded", from: account, to: CONTRACT_ADDRESSES.lottery, hash: tx.hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx", details: `Contract call: Lottery#stopGame\n  From: ${account}`, result: tx.hash.slice(0, 20) });
      await tx.wait();
      showMessage("success", "⏹ Game stopped. Players refunded. Ready for new round.");
      addSystemNotif("Game stopped — refunds issued. Start new game when ready.");
      await fetchContractState(lotteryContract, account, ticketContract);
    } catch (err) { showMessage("error", err.reason || "Failed to stop game!"); }
    finally { setLoading(false); }
  };

  // ── Admin: Pick winner ───────────────────────────────────────
  const pickWinner = async () => {
    if (!lotteryContract) return;
    try {
      setLoading(true);
      const tx = await lotteryContract.pickWinner();
      addTx({ type: "pending", method: "Lottery#pickWinner", details: "Drawing winner...", from: account, to: CONTRACT_ADDRESSES.lottery, hash: tx.hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx", details: `Contract call: Lottery#pickWinner\n  Admin: ${account}`, result: tx.hash.slice(0, 20) });
      await tx.wait();
      showMessage("success", "🏆 Winner picked!");
      await fetchContractState(lotteryContract, account, ticketContract);
    } catch (err) { showMessage("error", err.reason || "Failed to pick winner!"); }
    finally { setLoading(false); }
  };

  // ── Admin: Rollover ──────────────────────────────────────────
  const rolloverRound = async () => {
    if (!lotteryContract) return;
    try {
      setLoading(true);
      const tx = await lotteryContract.rolloverRound();
      await tx.wait();
      showMessage("success", "🔄 Prize rolled to next round!");
      await fetchContractState(lotteryContract, account, ticketContract);
    } catch (err) { showMessage("error", err.reason || "Failed!"); }
    finally { setLoading(false); }
  };

  // ── Player: Enter lottery ─────────────────────────────────────
  const enterLottery = async () => {
    if (!lotteryContract) return showMessage("error", "Connect wallet first!");
    if (isAdmin)          return showMessage("error", "Admin cannot participate!");
    // Always fetch fresh state before validating
    try {
      const freshState = await lotteryContract.getLotteryState();
      setLotteryState(freshState);
      if (freshState !== "OPEN") return showMessage("error", `Lottery is ${freshState} — wait for admin to open the game.`);
    } catch { return showMessage("error", "Could not read contract state. Check connection."); }

    try {
      setLoading(true);
      const price = await lotteryContract.ticketPrice();
      const tx    = await lotteryContract.enterLottery({ value: price });
      addTx({ type: "pending", method: "LotteryTicket#mintTicket", details: "Pending — minting NFT ticket...", from: account, to: CONTRACT_ADDRESSES.lotteryTicket, hash: tx.hash });
      addRpc({ method: "eth_sendRawTransaction", type: "tx", details: `Contract call: Lottery#enterLottery\n  From: ${account}\n  Value: ${ethers.formatEther(price)} ETH`, result: tx.hash.slice(0, 20) });
      showMessage("success", "⏳ Minting your NFT ticket...");
      await tx.wait();
      showMessage("success", "🎟️ Ticket minted! You're in the draw!");
      await fetchContractState(lotteryContract, account, ticketContract);
    } catch (err) { showMessage("error", err.reason || "Transaction failed!"); }
    finally { setLoading(false); }
  };

  // Helpers
  const showMessage = (type, text) => { setTxMessage({ type, text }); setTimeout(() => setTxMessage(null), 5000); };
  const addActivity = (text, type) => setActivities(p => [{ id: Date.now(), text, time: nowStr(), type }, ...p.slice(0, 14)]);
  const addTx       = (tx)         => setTxFeed(p  => [{ id: Date.now(), time: nowStr(), ...tx  }, ...p.slice(0, 29)]);
  const addRpc      = (rpc)        => setRpcFeed(p  => [{ id: Date.now(), time: nowStr(), ...rpc }, ...p.slice(0, 49)]);
  const shortAddr   = (addr)       => addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";
  const nowStr      = ()           => new Date().toLocaleTimeString();

  const shared = {
    account, lotteryContract, ticketContract, governanceContract,
    lotteryState, currentRound, prizePool, ticketPrice,
    players, winners, myTickets, myEntries, totalTickets, myBalance,
    loading, network, setNetwork, activeTab, setActiveTab,
    activities, txFeed, rpcFeed, isAdmin, shortAddr,
  };

  return (
    <div className="min-h-screen bg-[#080b14] text-white" style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-pink-600/8 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-indigo-600/8 rounded-full blur-3xl" />
      </div>
      <div className="relative z-10">
        <Navbar
          account={account} onConnect={connectWallet} onDisconnect={disconnectWallet}
          network={network} setNetwork={setNetwork} shortAddr={shortAddr}
          activeTab={activeTab} setActiveTab={setActiveTab}
          unreadCount={unreadCount} notifications={notifications} onMarkAllRead={markAllRead}
          isAdmin={isAdmin} myBalance={myBalance}
          lotteryState={lotteryState} currentRound={currentRound}
        />
        {txMessage && (
          <div className={`fixed top-20 right-4 z-50 px-5 py-3 rounded-xl text-sm font-semibold shadow-2xl border ${
            txMessage.type === "success" ? "bg-emerald-950 border-emerald-500/40 text-emerald-300" : "bg-red-950 border-red-500/40 text-red-300"
          }`}>{txMessage.text}</div>
        )}
        {isAdmin ? (
          <AdminDashboard {...shared} onStartGame={startGame} onPickWinner={pickWinner} onRollover={rolloverRound} onStopGame={stopGame} />
        ) : (
          <PlayerDashboard {...shared} onEnter={enterLottery} onConnect={connectWallet} onDisconnect={disconnectWallet} />
        )}
      </div>
    </div>
  );
}