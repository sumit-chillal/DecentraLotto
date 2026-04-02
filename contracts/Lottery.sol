// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "./LotteryTicket.sol";

/**
 * @title Lottery
 * @dev Decentralized multi-round lottery with NFT tickets
 * Admin (owner/manager) CANNOT participate as a player
 */
contract Lottery is ReentrancyGuard, Ownable, Pausable {

    LotteryTicket public ticketContract;

    uint256 public ticketPrice;
    uint256 public currentRound;
    uint256 public maxPlayersPerRound;
    bool    public gameStarted;          // Admin must start game first

    enum LotteryState { WAITING, OPEN, CALCULATING, CLOSED }
    LotteryState public lotteryState;

    struct Round {
        uint256 roundId;
        uint256 prizePool;
        address winner;
        uint256 winnerTicketId;
        uint256 startTime;
        uint256 endTime;
        bool    prizeDistributed;
        bool    rolledOver;
        uint256 playerCount;
    }

    mapping(uint256 => Round)                           public rounds;
    mapping(uint256 => address[])                       public roundPlayers;
    mapping(uint256 => mapping(address => uint256))     public playerEntries;
    address[]                                           public allWinners;

    uint256 public constant MAX_ENTRIES_PER_PLAYER = 5;
    uint256 public constant MIN_PLAYERS_TO_DRAW    = 2;

    event LotteryEntered(address indexed player, uint256 indexed roundId, uint256 ticketId, uint256 amount);
    event WinnerPicked(address indexed winner, uint256 indexed roundId, uint256 prize, uint256 ticketId);
    event RoundStarted(uint256 indexed roundId, uint256 ticketPrice);
    event PrizeRolledOver(uint256 indexed fromRound, uint256 indexed toRound, uint256 amount);
    event TicketPriceChanged(uint256 oldPrice, uint256 newPrice);
    event GameStarted(uint256 indexed roundId, address admin);

    modifier isOpen() {
        require(lotteryState == LotteryState.OPEN, "Lottery is not open");
        _;
    }

    // ── NEW: Admin cannot participate as a player ─────────────────
    modifier notAdmin() {
        require(msg.sender != owner(), "Admin cannot participate in the lottery");
        _;
    }

    constructor(
        address _ticketContract,
        uint256 _ticketPrice,
        uint256 _maxPlayers
    ) Ownable(msg.sender) {
        ticketContract    = LotteryTicket(_ticketContract);
        ticketPrice       = _ticketPrice;
        maxPlayersPerRound = _maxPlayers;
        currentRound      = 1;
        lotteryState      = LotteryState.WAITING; // Starts in WAITING state
        gameStarted       = false;

        rounds[1] = Round({
            roundId:          1,
            prizePool:        0,
            winner:           address(0),
            winnerTicketId:   0,
            startTime:        0,
            endTime:          0,
            prizeDistributed: false,
            rolledOver:       false,
            playerCount:      0
        });
    }

    // ── Admin starts the game ─────────────────────────────────────
    /**
     * @dev Admin must call this to open the lottery for entries
     * Only owner can start. Once started, admin cannot enter.
     */
    function startGame() external onlyOwner {
        require(!gameStarted || lotteryState == LotteryState.CLOSED, "Game already running");
        gameStarted  = true;
        lotteryState = LotteryState.OPEN;
        rounds[currentRound].startTime = block.timestamp;
        emit GameStarted(currentRound, msg.sender);
        emit RoundStarted(currentRound, ticketPrice);
    }

    // ── Player enters lottery ─────────────────────────────────────
    /**
     * @dev notAdmin modifier ensures owner cannot enter
     */
    function enterLottery() external payable nonReentrant whenNotPaused isOpen notAdmin {
        require(msg.value == ticketPrice, "Send exact ticket price");
        require(
            playerEntries[currentRound][msg.sender] < MAX_ENTRIES_PER_PLAYER,
            "Max entries per player reached"
        );

        roundPlayers[currentRound].push(msg.sender);
        rounds[currentRound].prizePool   += msg.value;
        rounds[currentRound].playerCount++;
        playerEntries[currentRound][msg.sender]++;

        uint256 ticketId = ticketContract.mintTicket(msg.sender, currentRound);

        emit LotteryEntered(msg.sender, currentRound, ticketId, msg.value);

        if (roundPlayers[currentRound].length >= maxPlayersPerRound) {
            lotteryState = LotteryState.CALCULATING;
        }
    }

    // ── Admin picks winner ────────────────────────────────────────
    function pickWinner() external onlyOwner nonReentrant {
        require(
            lotteryState == LotteryState.OPEN || lotteryState == LotteryState.CALCULATING,
            "Cannot pick winner now"
        );
        require(roundPlayers[currentRound].length >= MIN_PLAYERS_TO_DRAW, "Not enough players");

        lotteryState = LotteryState.CALCULATING;

        uint256 randomIndex = _generateRandom() % roundPlayers[currentRound].length;
        address winner      = roundPlayers[currentRound][randomIndex];

        uint256[] memory winnerTickets = ticketContract.getPlayerTickets(winner);
        uint256 winnerTicketId         = winnerTickets[winnerTickets.length - 1];

        ticketContract.markAsWinner(winnerTicketId);

        rounds[currentRound].winner          = winner;
        rounds[currentRound].winnerTicketId  = winnerTicketId;
        rounds[currentRound].endTime         = block.timestamp;
        rounds[currentRound].prizeDistributed = true;

        uint256 prize = rounds[currentRound].prizePool;
        allWinners.push(winner);

        (bool success, ) = payable(winner).call{value: prize}("");
        require(success, "Prize transfer failed");

        emit WinnerPicked(winner, currentRound, prize, winnerTicketId);

        _startNextRound(false, 0);
    }

    // ── Admin rollover ────────────────────────────────────────────
    function rolloverRound() external onlyOwner {
        require(lotteryState == LotteryState.OPEN, "Lottery not open");
        require(roundPlayers[currentRound].length < MIN_PLAYERS_TO_DRAW, "Enough players exist, pick winner");

        uint256 rolloverAmount         = rounds[currentRound].prizePool;
        rounds[currentRound].rolledOver = true;
        rounds[currentRound].endTime   = block.timestamp;

        emit PrizeRolledOver(currentRound, currentRound + 1, rolloverAmount);
        _startNextRound(true, rolloverAmount);
    }

    // ── Internal ──────────────────────────────────────────────────
    function _startNextRound(bool withRollover, uint256 rolloverAmount) internal {
        currentRound++;
        lotteryState = LotteryState.OPEN;

        rounds[currentRound] = Round({
            roundId:          currentRound,
            prizePool:        withRollover ? rolloverAmount : 0,
            winner:           address(0),
            winnerTicketId:   0,
            startTime:        block.timestamp,
            endTime:          0,
            prizeDistributed: false,
            rolledOver:       false,
            playerCount:      0
        });

        emit RoundStarted(currentRound, ticketPrice);
    }

    function _generateRandom() internal view returns (uint256) {
        return uint256(keccak256(abi.encodePacked(
            block.timestamp, block.prevrandao,
            roundPlayers[currentRound].length,
            currentRound, msg.sender
        )));
    }

    // ── Admin controls ────────────────────────────────────────────
    function setTicketPrice(uint256 _newPrice) external onlyOwner {
        require(_newPrice > 0, "Price must be > 0");
        emit TicketPriceChanged(ticketPrice, _newPrice);
        ticketPrice = _newPrice;
    }

    function pause()   external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    // ── View functions ────────────────────────────────────────────
    function getCurrentPlayers()  external view returns (address[] memory) { return roundPlayers[currentRound]; }
    function getCurrentPrizePool() external view returns (uint256) { return rounds[currentRound].prizePool; }
    function getRoundInfo(uint256 roundId) external view returns (Round memory) { return rounds[roundId]; }
    function getAllWinners()       external view returns (address[] memory) { return allWinners; }
    function getPlayerEntries(address player) external view returns (uint256) { return playerEntries[currentRound][player]; }

    function getLotteryState() external view returns (string memory) {
        if (lotteryState == LotteryState.WAITING)     return "WAITING";
        if (lotteryState == LotteryState.OPEN)         return "OPEN";
        if (lotteryState == LotteryState.CALCULATING)  return "CALCULATING";
        return "CLOSED";
    }
}
