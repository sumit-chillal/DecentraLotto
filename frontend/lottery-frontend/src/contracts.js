export const CONTRACT_ADDRESSES = {
  lottery:      "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
  lotteryTicket:"0x5FbDB2315678afecb367f032d93F642f64180aa3",
  governance:   "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
};

export const LOTTERY_ABI = [
  // Admin
  "function startGame() external",
  "function stopGame() external",           // NEW — reset/refund round
  "function pickWinner() external",
  "function rolloverRound() external",
  "function setTicketPrice(uint256) external",
  "function pause() external",
  "function unpause() external",

  // Player
  "function enterLottery() payable",

  // View
  "function getCurrentPlayers() view returns (address[])",
  "function getCurrentPlayerCount() view returns (uint256)",  // NEW — unique players
  "function getCurrentPrizePool() view returns (uint256)",
  "function getRoundInfo(uint256) view returns (tuple(uint256,uint256,address,uint256,uint256,uint256,bool,bool,uint256))",
  "function getAllWinners() view returns (address[])",
  "function getLotteryState() view returns (string)",
  "function currentRound() view returns (uint256)",
  "function ticketPrice() view returns (uint256)",
  "function getPlayerEntries(address) view returns (uint256)",
  "function gameStarted() view returns (bool)",

  // Events
  "event LotteryEntered(address indexed player, uint256 indexed roundId, uint256 ticketId, uint256 amount)",
  "event WinnerPicked(address indexed winner, uint256 indexed roundId, uint256 prize, uint256 ticketId)",
  "event RoundStarted(uint256 indexed roundId, uint256 ticketPrice)",
  "event GameStarted(uint256 indexed roundId, address admin)",
  "event GameStopped(uint256 indexed roundId, address admin)",
  "event PrizeRolledOver(uint256 indexed fromRound, uint256 indexed toRound, uint256 amount)",
];

export const TICKET_ABI = [
  "function getPlayerTickets(address) view returns (uint256[])",
  "function ticketInfo(uint256) view returns (tuple(uint256,uint256,address,uint256,bool))",
  "function totalTickets() view returns (uint256)",
  "function ownerOf(uint256) view returns (address)",
];

export const GOVERNANCE_ABI = [
  "function createProposal(uint8, uint256) returns (uint256)",
  "function castVote(uint256, bool) external",
  "function executeProposal(uint256) external",
  "function getProposal(uint256) view returns (tuple(uint256,uint8,uint8,address,uint256,uint256,uint256,uint256,uint256,bool))",
  "function getAllProposals() view returns (uint256[])",
  "function getVotingStatus(uint256) view returns (uint256,uint256,bool,uint256)",
  "function hasVoted(uint256, address) view returns (bool)",
];