// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title LotteryTicket
 * @dev Each lottery entry mints a unique NFT ticket (ERC-721)
 */
contract LotteryTicket is ERC721, Ownable {

    // Simple counter replacing deprecated Counters.sol
    uint256 private _ticketIds;

    struct TicketInfo {
        uint256 ticketId;
        uint256 roundId;
        address originalOwner;
        uint256 timestamp;
        bool isWinner;
    }

    mapping(uint256 => TicketInfo) public ticketInfo;
    mapping(uint256 => uint256[]) public roundTickets;
    mapping(address => uint256[]) public playerTickets;

    address public lotteryContract;

    event TicketMinted(uint256 indexed ticketId, uint256 indexed roundId, address indexed player);
    event TicketMarkedWinner(uint256 indexed ticketId, uint256 indexed roundId);

    modifier onlyLottery() {
        require(msg.sender == lotteryContract, "Only lottery contract can call this");
        _;
    }

    constructor() ERC721("LotteryTicket", "LTKT") Ownable(msg.sender) {}

    function setLotteryContract(address _lottery) external onlyOwner {
        lotteryContract = _lottery;
    }

    function mintTicket(address player, uint256 roundId) external onlyLottery returns (uint256) {
        _ticketIds++;
        uint256 newTicketId = _ticketIds;

        _mint(player, newTicketId);

        ticketInfo[newTicketId] = TicketInfo({
            ticketId: newTicketId,
            roundId: roundId,
            originalOwner: player,
            timestamp: block.timestamp,
            isWinner: false
        });

        roundTickets[roundId].push(newTicketId);
        playerTickets[player].push(newTicketId);

        emit TicketMinted(newTicketId, roundId, player);
        return newTicketId;
    }

    function markAsWinner(uint256 ticketId) external onlyLottery {
        ticketInfo[ticketId].isWinner = true;
        emit TicketMarkedWinner(ticketId, ticketInfo[ticketId].roundId);
    }

    function getRoundTickets(uint256 roundId) external view returns (uint256[] memory) {
        return roundTickets[roundId];
    }

    function getPlayerTickets(address player) external view returns (uint256[] memory) {
        return playerTickets[player];
    }

    function totalTickets() external view returns (uint256) {
        return _ticketIds;
    }
}