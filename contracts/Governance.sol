// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./Lottery.sol";

/**
 * @title Governance
 * @dev Allows players to vote on lottery rules (ticket price, max players)
 * This makes the lottery truly decentralized — community controls the rules
 */
contract Governance is Ownable {

    Lottery public lotteryContract;

    // ─── Proposal Types ───────────────────────────────────────────
    enum ProposalType { CHANGE_TICKET_PRICE, CHANGE_MAX_PLAYERS }
    enum ProposalStatus { ACTIVE, PASSED, REJECTED, EXECUTED }

    // ─── Proposal Structure ───────────────────────────────────────
    struct Proposal {
        uint256 proposalId;
        ProposalType proposalType;
        ProposalStatus status;
        address proposer;
        uint256 newValue;         // The value being voted on
        uint256 votesFor;         // Votes in favor
        uint256 votesAgainst;     // Votes against
        uint256 createdAt;
        uint256 votingDeadline;   // Voting open for 3 days
        bool executed;
    }

    uint256 private _proposalIds;

    // proposalId → Proposal
    mapping(uint256 => Proposal) public proposals;

    // proposalId → voter → has voted
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    // All proposal IDs
    uint256[] public allProposalIds;

    uint256 public constant VOTING_PERIOD = 3 days;
    uint256 public constant MIN_VOTES_TO_PASS = 2; // For demo; increase for production

    // ─── Events ───────────────────────────────────────────────────
    event ProposalCreated(uint256 indexed proposalId, ProposalType proposalType, uint256 newValue, address proposer);
    event VoteCast(uint256 indexed proposalId, address indexed voter, bool support);
    event ProposalExecuted(uint256 indexed proposalId, uint256 newValue);
    event ProposalRejected(uint256 indexed proposalId);

    // ─── Constructor ──────────────────────────────────────────────
    constructor(address _lotteryContract) Ownable(msg.sender) {
        lotteryContract = Lottery(payable(_lotteryContract));
    }

    // ─── Core Functions ───────────────────────────────────────────

    /**
     * @dev Any player can create a proposal to change lottery rules
     * @param proposalType 0 = change ticket price, 1 = change max players
     * @param newValue The proposed new value
     */
    function createProposal(
        ProposalType proposalType,
        uint256 newValue
    ) external returns (uint256) {
        require(newValue > 0, "Value must be greater than 0");

        _proposalIds++;
        uint256 newProposalId = _proposalIds;

        proposals[newProposalId] = Proposal({
            proposalId: newProposalId,
            proposalType: proposalType,
            status: ProposalStatus.ACTIVE,
            proposer: msg.sender,
            newValue: newValue,
            votesFor: 0,
            votesAgainst: 0,
            createdAt: block.timestamp,
            votingDeadline: block.timestamp + VOTING_PERIOD,
            executed: false
        });

        allProposalIds.push(newProposalId);

        emit ProposalCreated(newProposalId, proposalType, newValue, msg.sender);
        return newProposalId;
    }

    /**
     * @dev Cast a vote on an active proposal
     * Each wallet gets one vote per proposal
     * @param proposalId The proposal to vote on
     * @param support true = vote FOR, false = vote AGAINST
     */
    function castVote(uint256 proposalId, bool support) external {
        Proposal storage proposal = proposals[proposalId];

        require(proposal.proposalId != 0, "Proposal does not exist");
        require(proposal.status == ProposalStatus.ACTIVE, "Proposal not active");
        require(block.timestamp <= proposal.votingDeadline, "Voting period ended");
        require(!hasVoted[proposalId][msg.sender], "Already voted");

        hasVoted[proposalId][msg.sender] = true;

        if (support) {
            proposal.votesFor++;
        } else {
            proposal.votesAgainst++;
        }

        emit VoteCast(proposalId, msg.sender, support);

        // Auto-finalize if enough votes collected
        _checkAndFinalize(proposalId);
    }

    /**
     * @dev Execute a passed proposal — applies the change to the lottery
     */
    function executeProposal(uint256 proposalId) external onlyOwner {
        Proposal storage proposal = proposals[proposalId];

        require(proposal.status == ProposalStatus.PASSED, "Proposal has not passed");
        require(!proposal.executed, "Already executed");

        proposal.executed = true;
        proposal.status = ProposalStatus.EXECUTED;

        // Apply the change to the lottery contract
        if (proposal.proposalType == ProposalType.CHANGE_TICKET_PRICE) {
            lotteryContract.setTicketPrice(proposal.newValue);
        }

        emit ProposalExecuted(proposalId, proposal.newValue);
    }

    // ─── Internal Functions ───────────────────────────────────────

    /**
     * @dev Check if proposal should be finalized after each vote
     */
    function _checkAndFinalize(uint256 proposalId) internal {
        Proposal storage proposal = proposals[proposalId];
        uint256 totalVotes = proposal.votesFor + proposal.votesAgainst;

        if (totalVotes < MIN_VOTES_TO_PASS) return;

        if (proposal.votesFor > proposal.votesAgainst) {
            proposal.status = ProposalStatus.PASSED;
        } else {
            proposal.status = ProposalStatus.REJECTED;
            emit ProposalRejected(proposalId);
        }
    }

    // ─── View Functions ───────────────────────────────────────────

    function getProposal(uint256 proposalId) external view returns (Proposal memory) {
        return proposals[proposalId];
    }

    function getAllProposals() external view returns (uint256[] memory) {
        return allProposalIds;
    }

    function getVotingStatus(uint256 proposalId) external view returns (
        uint256 votesFor,
        uint256 votesAgainst,
        bool isActive,
        uint256 timeLeft
    ) {
        Proposal memory p = proposals[proposalId];
        uint256 tLeft = block.timestamp < p.votingDeadline
            ? p.votingDeadline - block.timestamp
            : 0;

        return (p.votesFor, p.votesAgainst, p.status == ProposalStatus.ACTIVE, tLeft);
    }
}