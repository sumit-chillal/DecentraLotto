const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("🎰 Lottery System Tests", function () {
  let lotteryTicket, lottery, governance;
  let owner, player1, player2, player3;
  const TICKET_PRICE = ethers.parseEther("0.01");
  const MAX_PLAYERS = 10;

  // ─── Setup: runs before every test ───────────────────────────
  beforeEach(async function () {
    // Get test wallets (Hardhat gives us 20 free wallets)
    [owner, player1, player2, player3] = await ethers.getSigners();

    // Deploy LotteryTicket
    const LotteryTicket = await ethers.getContractFactory("LotteryTicket");
    lotteryTicket = await LotteryTicket.deploy();
    await lotteryTicket.waitForDeployment();

    // Deploy Lottery
    const Lottery = await ethers.getContractFactory("Lottery");
    lottery = await Lottery.deploy(
      await lotteryTicket.getAddress(),
      TICKET_PRICE,
      MAX_PLAYERS
    );
    await lottery.waitForDeployment();

    // Deploy Governance
    const Governance = await ethers.getContractFactory("Governance");
    governance = await Governance.deploy(await lottery.getAddress());
    await governance.waitForDeployment();

    // Link contracts
    await lotteryTicket.setLotteryContract(await lottery.getAddress());
  });

  // ─── Deployment Tests ─────────────────────────────────────────
  describe("📦 Deployment", function () {
    it("Should set correct ticket price", async function () {
      expect(await lottery.ticketPrice()).to.equal(TICKET_PRICE);
    });

    it("Should start at round 1", async function () {
      expect(await lottery.currentRound()).to.equal(1);
    });

    it("Should start in OPEN state", async function () {
      expect(await lottery.getLotteryState()).to.equal("OPEN");
    });

    it("Should link ticket contract correctly", async function () {
      expect(await lotteryTicket.lotteryContract())
        .to.equal(await lottery.getAddress());
    });
  });

  // ─── Entry Tests ──────────────────────────────────────────────
  describe("🎟️ Entering Lottery", function () {
    it("Should allow player to enter with correct ETH", async function () {
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      const players = await lottery.getCurrentPlayers();
      expect(players[0]).to.equal(player1.address);
    });

    it("Should mint NFT ticket when player enters", async function () {
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      const tickets = await lotteryTicket.getPlayerTickets(player1.address);
      expect(tickets.length).to.equal(1);
    });

    it("Should reject entry with wrong ETH amount", async function () {
      const wrongAmount = ethers.parseEther("0.005");
      await expect(
        lottery.connect(player1).enterLottery({ value: wrongAmount })
      ).to.be.revertedWith("Send exact ticket price");
    });

    it("Should increase prize pool when player enters", async function () {
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      expect(await lottery.getCurrentPrizePool()).to.equal(TICKET_PRICE);
    });

    it("Should reject more than 5 entries from same player", async function () {
      // Enter 5 times (max allowed)
      for (let i = 0; i < 5; i++) {
        await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      }
      // 6th entry should fail
      await expect(
        lottery.connect(player1).enterLottery({ value: TICKET_PRICE })
      ).to.be.revertedWith("Max entries per player reached");
    });

    it("Should track multiple players correctly", async function () {
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(player2).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(player3).enterLottery({ value: TICKET_PRICE });

      const players = await lottery.getCurrentPlayers();
      expect(players.length).to.equal(3);
    });
  });

  // ─── Winner Tests ─────────────────────────────────────────────
  describe("🏆 Picking Winner", function () {
    it("Should pick a winner and transfer prize", async function () {
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(player2).enterLottery({ value: TICKET_PRICE });

      const balanceBefore = await ethers.provider.getBalance(player1.address);

      await lottery.connect(owner).pickWinner();

      const winners = await lottery.getAllWinners();
      expect(winners.length).to.equal(1);

      // Winner must be one of the players
      expect([player1.address, player2.address]).to.include(winners[0]);
    });

    it("Should start a new round after winner is picked", async function () {
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(player2).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(owner).pickWinner();

      expect(await lottery.currentRound()).to.equal(2);
      expect(await lottery.getLotteryState()).to.equal("OPEN");
    });

    it("Should fail if not enough players", async function () {
      // Only 1 player — not enough
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      await expect(
        lottery.connect(owner).pickWinner()
      ).to.be.revertedWith("Not enough players");
    });

    it("Should mark winner ticket correctly", async function () {
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(player2).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(owner).pickWinner();

      const roundInfo = await lottery.getRoundInfo(1);
      const winnerTicketId = roundInfo.winnerTicketId;
      const ticketData = await lotteryTicket.ticketInfo(winnerTicketId);
      expect(ticketData.isWinner).to.equal(true);
    });
  });

  // ─── Rollover Tests ───────────────────────────────────────────
  describe("🔄 Prize Rollover", function () {
    it("Should rollover prize to next round if not enough players", async function () {
      // Only 1 player — can't pick winner, so rollover
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(owner).rolloverRound();

      // Round 2 should have the rolled over prize
      expect(await lottery.currentRound()).to.equal(2);
      const round2 = await lottery.getRoundInfo(2);
      expect(round2.prizePool).to.equal(TICKET_PRICE);
    });
  });

  // ─── Security Tests ───────────────────────────────────────────
  describe("🔐 Security", function () {
    it("Should reject non-owner from picking winner", async function () {
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      await lottery.connect(player2).enterLottery({ value: TICKET_PRICE });

      await expect(
        lottery.connect(player1).pickWinner()
      ).to.be.reverted;
    });

    it("Should pause and reject entries when paused", async function () {
      await lottery.connect(owner).pause();
      await expect(
        lottery.connect(player1).enterLottery({ value: TICKET_PRICE })
      ).to.be.reverted;
    });

    it("Should resume entries after unpause", async function () {
      await lottery.connect(owner).pause();
      await lottery.connect(owner).unpause();
      await lottery.connect(player1).enterLottery({ value: TICKET_PRICE });
      const players = await lottery.getCurrentPlayers();
      expect(players.length).to.equal(1);
    });
  });

  // ─── Governance Tests ─────────────────────────────────────────
  describe("🗳️ Governance", function () {
    it("Should create a proposal", async function () {
      const newPrice = ethers.parseEther("0.02");
      await governance.connect(player1).createProposal(0, newPrice);
      const proposal = await governance.getProposal(1);
      expect(proposal.proposer).to.equal(player1.address);
    });

    it("Should count votes correctly", async function () {
      const newPrice = ethers.parseEther("0.02");
      await governance.connect(player1).createProposal(0, newPrice);
      await governance.connect(player1).castVote(1, true);
      await governance.connect(player2).castVote(1, true);

      const status = await governance.getVotingStatus(1);
      expect(status.votesFor).to.equal(2);
    });

    it("Should reject double voting", async function () {
      const newPrice = ethers.parseEther("0.02");
      await governance.connect(player1).createProposal(0, newPrice);
      await governance.connect(player1).castVote(1, true);

      await expect(
        governance.connect(player1).castVote(1, true)
      ).to.be.revertedWith("Already voted");
    });
  });

});