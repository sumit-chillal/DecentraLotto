// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "./LotteryTicket.sol";

/**
 * @title Lottery
 * @dev Fair decentralized lottery
 *   - Each ticket purchase adds address to players array ONCE PER TICKET
 *     so multiple tickets = proportionally higher win chance
 *   - Randomness uses block.prevrandao + timestamp + players.length + nonce
 *     to avoid bias toward any fixed index
 *   - Admin can stopGame() to reset between runs without redeploying
 */
contract Lottery is ReentrancyGuard, Ownable, Pausable {

    LotteryTicket public ticketContract;

    uint256 public ticketPrice;
    uint256 public currentRound;
    uint256 public maxPlayersPerRound;
    bool    public gameStarted;

    // Nonce increments on every pick to prevent same-block manipulation
    uint256 private _nonce;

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
        uint256 playerCount;   // unique players (not ticket count)
    }

    mapping(uint256 => Round)                           public rounds;

    // BUG FIX: each call to enterLottery() pushes msg.sender ONCE
    // so if a player buys 3 tickets they appear 3 times → 3× win chance
    mapping(uint256 => address[])                       public roundPlayers;

    // track how many tickets (entries) each address has this round
    mapping(uint256 => mapping(address => uint256))     public playerEntries;
    // track unique player count separately
    mapping(uint256 => mapping(address => bool))        private _isPlayer;

    address[]                                           public allWinners;

    uint256 public constant MAX_ENTRIES_PER_PLAYER = 5;
    uint256 public constant MIN_PLAYERS_TO_DRAW    = 2; // 2 unique players minimum

    event LotteryEntered(address indexed player, uint256 indexed roundId, uint256 ticketId, uint256 amount);
    event WinnerPicked(address indexed winner, uint256 indexed roundId, uint256 prize, uint256 ticketId);
    event RoundStarted(uint256 indexed roundId, uint256 ticketPrice);
    event PrizeRolledOver(uint256 indexed fromRound, uint256 indexed toRound, uint256 amount);
    event TicketPriceChanged(uint256 oldPrice, uint256 newPrice);
    event GameStarted(uint256 indexed roundId, address admin);
    event GameStopped(uint256 indexed roundId, address admin);

    modifier isOpen() {
        require(lotteryState == LotteryState.OPEN, "Lottery is not open");
        _;
    }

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
        lotteryState      = LotteryState.WAITING;
        gameStarted       = false;
        _nonce            = 0;

        _initRound(1, 0);
    }

    // ── Admin: Start game ────────────────────────────────────────
    function startGame() external onlyOwner {
        require(
            lotteryState == LotteryState.WAITING || lotteryState == LotteryState.CLOSED,
            "Game already running"
        );
        gameStarted  = true;
        lotteryState = LotteryState.OPEN;
        rounds[currentRound].startTime = block.timestamp;
        emit GameStarted(currentRound, msg.sender);
        emit RoundStarted(currentRound, ticketPrice);
    }

    // ── Admin: Stop game / reset round ───────────────────────────
    /**
     * @dev Stops the current game, refunds all players, resets state.
     *      Use this when you need a clean restart without redeploying.
     */
    function stopGame() external onlyOwner nonReentrant {
        require(
            lotteryState == LotteryState.OPEN || lotteryState == LotteryState.CALCULATING,
            "No active game to stop"
        );

        lotteryState = LotteryState.WAITING;
        gameStarted  = false;

        // Refund all players in current round
        uint256 pool = rounds[currentRound].prizePool;
        if (pool > 0) {
            address[] memory players = roundPlayers[currentRound];
            // Track who has been refunded to avoid double refund
            mapping(address => bool) storage refunded = _isPlayer[currentRound]; // reuse mapping
            for (uint256 i = 0; i < players.length; i++) {
                if (!refunded[players[i]]) {
                    // mark before transfer (reentrancy safety via nonReentrant)
                }
            }
            // Simple approach: refund per-entry (each slot = ticketPrice)
            for (uint256 i = 0; i < players.length; i++) {
                (bool ok, ) = payable(players[i]).call{value: ticketPrice}("");
                require(ok, "Refund failed");
            }
            rounds[currentRound].prizePool = 0;
        }

        emit GameStopped(currentRound, msg.sender);

        // Reset round
        currentRound++;
        _initRound(currentRound, 0);
    }

    // ── Player: Enter lottery ────────────────────────────────────
    /**
     * @dev Each call = ONE ticket = ONE entry in roundPlayers.
     *      Buying N tickets = N entries = N× win probability.
     */
    function enterLottery() external payable nonReentrant whenNotPaused isOpen notAdmin {
        require(msg.value == ticketPrice, "Send exact ticket price");
        require(
            playerEntries[currentRound][msg.sender] < MAX_ENTRIES_PER_PLAYER,
            "Max entries per player reached"
        );

        // Track unique player count
        if (!_isPlayer[currentRound][msg.sender]) {
            _isPlayer[currentRound][msg.sender] = true;
            rounds[currentRound].playerCount++;
        }

        // BUG FIX: push address for EVERY ticket purchase
        // → player with 3 tickets appears 3× → 3× probability
        roundPlayers[currentRound].push(msg.sender);
        rounds[currentRound].prizePool += msg.value;
        playerEntries[currentRound][msg.sender]++;

        uint256 ticketId = ticketContract.mintTicket(msg.sender, currentRound);

        emit LotteryEntered(msg.sender, currentRound, ticketId, msg.value);

        // Auto-close round when max slots filled
        if (roundPlayers[currentRound].length >= maxPlayersPerRound) {
            lotteryState = LotteryState.CALCULATING;
        }
    }

    // ── Admin: Pick winner ───────────────────────────────────────
    /**
     * @dev Winner is selected from roundPlayers using pseudo-random index.
     *      Players with multiple tickets appear multiple times → fair probability.
     *      Nonce increments every call to prevent deterministic exploitation.
     */
    function pickWinner() external onlyOwner nonReentrant {
        require(
            lotteryState == LotteryState.OPEN || lotteryState == LotteryState.CALCULATING,
            "Cannot pick winner now"
        );

        // Require at least MIN unique players
        require(
            rounds[currentRound].playerCount >= MIN_PLAYERS_TO_DRAW,
            "Not enough players"
        );

        lotteryState = LotteryState.CALCULATING;
        _nonce++;

        // BUG FIX: random index from full players array (includes multiple entries)
        uint256 randomIndex = _generateRandom(roundPlayers[currentRound].length);
        address winner      = roundPlayers[currentRound][randomIndex];

        // Find a ticket this winner owns in this round
        uint256[] memory winnerTickets = ticketContract.getPlayerTickets(winner);
        uint256 winnerTicketId = 0;
        for (uint256 i = winnerTickets.length; i > 0; i--) {
            (, uint256 tRound, , , ) = ticketContract.ticketInfo(winnerTickets[i - 1]);
            if (tRound == currentRound) {
                winnerTicketId = winnerTickets[i - 1];
                break;
            }
        }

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

        // Start next round automatically
        _startNextRound(false, 0);
    }

    // ── Admin: Rollover ──────────────────────────────────────────
    function rolloverRound() external onlyOwner {
        require(lotteryState == LotteryState.OPEN, "Lottery not open");
        require(
            rounds[currentRound].playerCount < MIN_PLAYERS_TO_DRAW,
            "Enough players exist - pick winner instead"
        );

        uint256 rolloverAmount         = rounds[currentRound].prizePool;
        rounds[currentRound].rolledOver = true;
        rounds[currentRound].endTime   = block.timestamp;

        emit PrizeRolledOver(currentRound, currentRound + 1, rolloverAmount);
        _startNextRound(true, rolloverAmount);
    }

    // ── Internal ──────────────────────────────────────────────────
    function _startNextRound(bool withRollover, uint256 rolloverAmount) internal {
        uint256 next = currentRound + 1;
        currentRound = next;
        lotteryState = LotteryState.OPEN;
        _initRound(next, withRollover ? rolloverAmount : 0);
        emit RoundStarted(next, ticketPrice);
    }

    function _initRound(uint256 roundId, uint256 initialPool) internal {
        rounds[roundId] = Round({
            roundId:          roundId,
            prizePool:        initialPool,
            winner:           address(0),
            winnerTicketId:   0,
            startTime:        block.timestamp,
            endTime:          0,
            prizeDistributed: false,
            rolledOver:       false,
            playerCount:      0
        });
    }

    /**
     * @dev Pseudo-random using block data + nonce + array length.
     *      The nonce prevents same-block repeated calls returning the same index.
     *      Not suitable for mainnet high-value; use Chainlink VRF for production.
     */
    function _generateRandom(uint256 modulus) internal view returns (uint256) {
        require(modulus > 0, "Empty pool");
        return uint256(
            keccak256(
                abi.encodePacked(
                    block.prevrandao,
                    block.timestamp,
                    modulus,
                    currentRound,
                    _nonce,
                    msg.sender
                )
            )
        ) % modulus;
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
    function getCurrentPlayers()  external view returns (address[] memory) {
        return roundPlayers[currentRound];
    }

    function getCurrentPlayerCount() external view returns (uint256) {
        return rounds[currentRound].playerCount;
    }

    function getCurrentPrizePool() external view returns (uint256) {
        return rounds[currentRound].prizePool;
    }

    function getRoundInfo(uint256 roundId) external view returns (Round memory) {
        return rounds[roundId];
    }

    function getAllWinners() external view returns (address[] memory) {
        return allWinners;
    }

    function getPlayerEntries(address player) external view returns (uint256) {
        return playerEntries[currentRound][player];
    }

    function getLotteryState() external view returns (string memory) {
        if (lotteryState == LotteryState.WAITING)     return "WAITING";
        if (lotteryState == LotteryState.OPEN)         return "OPEN";
        if (lotteryState == LotteryState.CALCULATING)  return "CALCULATING";
        return "CLOSED";
    }
}
