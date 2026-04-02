const hre = require("hardhat");

async function main() {
  const [owner] = await hre.ethers.getSigners();

  // Your MetaMask Account 2 and 3 addresses
  // Replace these with the actual addresses shown in MetaMask
  const accounts = [
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Hardhat Account #1
    "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // Hardhat Account #2
  ];

  for (const account of accounts) {
    const tx = await owner.sendTransaction({
      to: account,
      value: hre.ethers.parseEther("100"),
    });
    await tx.wait();
    console.log(`✅ Sent 100 ETH to ${account}`);
  }
}

main().catch(console.error);