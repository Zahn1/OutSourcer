const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying WorkRateEscrow contract...");

  // Get the contract factory
  const WorkRateEscrow = await hre.ethers.getContractFactory("WorkRateEscrow");
  
  // Deploy the contract
  const workRateEscrow = await WorkRateEscrow.deploy();
  
  await workRateEscrow.waitForDeployment();
  
  // Get the deployed contract address
  const contractAddress = await workRateEscrow.getAddress();
  
  console.log(`WorkRateEscrow deployed to: ${contractAddress}`);

  // Save the contract address to frontend config
  const configPath = path.join(__dirname, "../../frontend/src/constants/config.js");
  const configContent = `// Contract configuration
export const CONTRACT_ADDRESS = "${contractAddress}";

// Network configuration
export const SUPPORTED_CHAIN_ID = 1337; // Hardhat local network
export const SUPPORTED_CHAIN_NAME = "Hardhat";
`;
  
  fs.writeFileSync(configPath, configContent);
  console.log(`Contract address saved to frontend config: ${configPath}`);

  // Save the ABI to frontend
  const artifact = await hre.artifacts.readArtifact("WorkRateEscrow");
  const abiPath = path.join(__dirname, "../../frontend/src/constants/abi.json");
  fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2));
  console.log(`ABI saved to frontend: ${abiPath}`);

  console.log("Deployment completed successfully!");
}

// Handle errors
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});