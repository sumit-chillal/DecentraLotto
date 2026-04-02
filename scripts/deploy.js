const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying Lottery System...\n");

  // Get the deployer's wallet
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log(
    "Account balance:",
    (await hre.ethers.provider.getBalance(deployer.address)).toString(),
    "\n"
  );

  // ─── Step 1: Deploy LotteryTicket (NFT contract) ───────────────
  console.log("📦 Deploying LotteryTicket NFT contract...");
  const LotteryTicket = await hre.ethers.getContractFactory("LotteryTicket");
  const lotteryTicket = await LotteryTicket.deploy();
  await lotteryTicket.waitForDeployment();
  const ticketAddress = await lotteryTicket.getAddress();
  console.log("✅ LotteryTicket deployed to:", ticketAddress);

  // ─── Step 2: Deploy Lottery (main contract) ────────────────────
  console.log("\n📦 Deploying Lottery contract...");
  const ticketPrice = hre.ethers.parseEther("0.01"); // 0.01 ETH per ticket
  const maxPlayers = 10; // Max players per round

  const Lottery = await hre.ethers.getContractFactory("Lottery");
  const lottery = await Lottery.deploy(ticketAddress, ticketPrice, maxPlayers);
  await lottery.waitForDeployment();
  const lotteryAddress = await lottery.getAddress();
  console.log("✅ Lottery deployed to:", lotteryAddress);

  // ─── Step 3: Deploy Governance contract ───────────────────────
  console.log("\n📦 Deploying Governance contract...");
  const Governance = await hre.ethers.getContractFactory("Governance");
  const governance = await Governance.deploy(lotteryAddress);
  await governance.waitForDeployment();
  const governanceAddress = await governance.getAddress();
  console.log("✅ Governance deployed to:", governanceAddress);

  // ─── Step 4: Link LotteryTicket → Lottery ─────────────────────
  console.log("\n🔗 Linking contracts...");
  const linkTx = await lotteryTicket.setLotteryContract(lotteryAddress);
  await linkTx.wait();
  console.log("✅ LotteryTicket linked to Lottery contract");

  // ─── Step 5: Print Summary ─────────────────────────────────────
  console.log("\n========================================");
  console.log("🎉 DEPLOYMENT COMPLETE!");
  console.log("========================================");
  console.log("LotteryTicket:", ticketAddress);
  console.log("Lottery:      ", lotteryAddress);
  console.log("Governance:   ", governanceAddress);
  console.log("Ticket Price: ", hre.ethers.formatEther(ticketPrice), "ETH");
  console.log("Max Players:  ", maxPlayers);
  console.log("========================================\n");

  // ─── Step 6: Save addresses to a file for frontend use ────────
  const fs = require("fs");
  const addresses = {
    lotteryTicket: ticketAddress,
    lottery: lotteryAddress,
    governance: governanceAddress,
    ticketPrice: ticketPrice.toString(),
    maxPlayers: maxPlayers,
    network: hre.network.name,
    deployedAt: new Date().toISOString(),
  };

  fs.writeFileSync(
    "deployed-addresses.json",
    JSON.stringify(addresses, null, 2)
  );
  console.log("📄 Contract addresses saved to deployed-addresses.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });