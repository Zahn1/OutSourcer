// Contract configuration - This will be updated by deploy script
export const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// Network configuration
export const SUPPORTED_CHAIN_ID = 1337; // Hardhat local network
export const SUPPORTED_CHAIN_NAME = "Hardhat";

// Job status mapping
export const JOB_STATUS = {
  0: "Created",
  1: "Funded",
  2: "Submitted",
  3: "Completed",
  4: "Cancelled"
};