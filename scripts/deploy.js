const { ethers } = require("hardhat");
const fs   = require("fs");
const path = require("path");

async function main() {
  const [owner, client, worker, supervisor] = await ethers.getSigners();

  console.log("\n====================================");
  console.log("  Deploying OutSourcer Marketplace");
  console.log("====================================");

  const JM = await ethers.getContractFactory("JobMarketplace");
  const marketplace = await JM.deploy();
  await marketplace.waitForDeployment();
  const address = await marketplace.getAddress();
  console.log("✅ Contract deployed to:", address);

  await marketplace.registerSupervisor(supervisor.address);
  console.log("✅ Supervisor registered:", supervisor.address);

  await marketplace.connect(worker).registerWorker("Alice Banda", "Web Development", 1, "BSc Computer Science");
  console.log("✅ Worker registered:", worker.address);

  const frontendSrc = path.join(__dirname, "../frontend/src");
  if (!fs.existsSync(frontendSrc)) fs.mkdirSync(frontendSrc, { recursive: true });

  fs.writeFileSync(
    path.join(frontendSrc, "contractAddresses.json"),
    JSON.stringify({ JobMarketplace: address, chainId: 1337 }, null, 2)
  );

  const abiDir = path.join(frontendSrc, "abi");
  if (!fs.existsSync(abiDir)) fs.mkdirSync(abiDir, { recursive: true });

  const artifact = require(`../artifacts/contracts/JobMarketplace.sol/JobMarketplace.json`);
  fs.writeFileSync(path.join(abiDir, "JobMarketplace.json"), JSON.stringify(artifact.abi, null, 2));

  console.log("✅ ABI + contract address saved to frontend/src/");
  console.log("\nNext steps:");
  console.log("  cd frontend && npm start");
  console.log("  python supervisor_ai.py  (in a separate terminal)\n");
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
