const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

async function deployFixture() {
  const [owner, client, worker, supervisor, stranger] = await ethers.getSigners();
  const JM = await ethers.getContractFactory("JobMarketplace");
  const marketplace = await JM.deploy();
  await marketplace.waitForDeployment();
  const payment = ethers.parseEther("1.0");
  return { marketplace, owner, client, worker, supervisor, stranger, payment };
}

async function fullSetup(marketplace, client, worker, supervisor, payment) {
  await marketplace.registerSupervisor(supervisor.address);
  await marketplace.connect(worker).registerWorker("Alice", "Coding", 1, "BSc CS");
  await marketplace.connect(client).postJob("Build App", "React dApp", "Coding", 1, { value: payment });
  await marketplace.connect(worker).acceptJob(1);
  await marketplace.connect(client).assignSupervisor(1, supervisor.address);
}

describe("JobMarketplace Tests", function () {

  it("Should register a worker", async function () {
    const { marketplace, worker } = await loadFixture(deployFixture);
    await marketplace.connect(worker).registerWorker("Alice", "Web Dev", 1, "BSc CS");
    const profile = await marketplace.getWorkerProfile(worker.address);
    expect(profile.isRegistered).to.equal(true);
    expect(profile.name).to.equal("Alice");
  });

  it("Should post a job and lock ETH", async function () {
    const { marketplace, client, payment } = await loadFixture(deployFixture);
    await marketplace.connect(client).postJob("Build Site", "React site", "Web Dev", 1, { value: payment });
    const job = await marketplace.getJob(1);
    expect(job.payment).to.equal(payment);
    expect(job.status).to.equal(0n); // OPEN
  });

  it("Should release funds after both approvals", async function () {
    const { marketplace, client, worker, supervisor, payment } = await loadFixture(deployFixture);
    await fullSetup(marketplace, client, worker, supervisor, payment);
    await marketplace.connect(worker).markComplete(1);
    const before = await ethers.provider.getBalance(worker.address);
    await marketplace.connect(client).clientApprove(1);
    await marketplace.connect(supervisor).supervisorApprove(1);
    const after = await ethers.provider.getBalance(worker.address);
    expect(after).to.be.gt(before);
    const job = await marketplace.getJob(1);
    expect(job.status).to.equal(5n); // PAID
  });

  it("Should lock funds on dispute", async function () {
    const { marketplace, client, worker, supervisor, payment } = await loadFixture(deployFixture);
    await fullSetup(marketplace, client, worker, supervisor, payment);
    await marketplace.connect(client).raiseDispute(1);
    const job = await marketplace.getJob(1);
    expect(job.status).to.equal(6n); // DISPUTED
  });

  it("Should block client from accepting own job", async function () {
    const { marketplace, client, payment } = await loadFixture(deployFixture);
    await marketplace.connect(client).registerWorker("Me", "Dev", 0, "None");
    await marketplace.connect(client).postJob("My Job", "Desc", "Dev", 0, { value: payment });
    await expect(marketplace.connect(client).acceptJob(1))
      .to.be.revertedWith("You can't accept your own job");
  });

  it("Should reject an unregistered worker accepting a job", async function () {
    const { marketplace, client, stranger, payment } = await loadFixture(deployFixture);
    await marketplace.connect(client).postJob("Build Site", "React site", "Web Dev", 1, { value: payment });
    await expect(marketplace.connect(stranger).acceptJob(1))
      .to.be.revertedWith("Must be a registered worker");
  });

  it("Should prevent double approval by the same party", async function () {
    const { marketplace, client, worker, supervisor, payment } = await loadFixture(deployFixture);
    await fullSetup(marketplace, client, worker, supervisor, payment);
    await marketplace.connect(worker).markComplete(1);
    await marketplace.connect(client).clientApprove(1);
    await expect(marketplace.connect(client).clientApprove(1))
      .to.be.revertedWith("Already approved");
  });

  it("Should verify the keccak256 job hash correctly", async function () {
    const { marketplace, client, payment } = await loadFixture(deployFixture);
    await marketplace.connect(client).postJob("Hash Test", "Check integrity", "Dev", 0, { value: payment });
    const job = await marketplace.getJob(1);
    const isValid = await marketplace.verifyJobHash(1, job.jobHash);
    expect(isValid).to.equal(true);
    const isInvalid = await marketplace.verifyJobHash(1, ethers.ZeroHash);
    expect(isInvalid).to.equal(false);
  });

  it("Should refund client and set CANCELLED status on cancelJob", async function () {
    const { marketplace, client, payment } = await loadFixture(deployFixture);
    await marketplace.connect(client).postJob("Refund Test", "To be cancelled", "Dev", 0, { value: payment });
    const before = await ethers.provider.getBalance(client.address);
    await marketplace.connect(client).cancelJob(1);
    const after = await ethers.provider.getBalance(client.address);
    expect(after).to.be.gt(before);
    const job = await marketplace.getJob(1);
    expect(job.status).to.equal(7n); // CANCELLED
  });

  it("Should deduct platform fee consistently when resolving a dispute", async function () {
    const { marketplace, owner, client, worker, supervisor, payment } = await loadFixture(deployFixture);
    await fullSetup(marketplace, client, worker, supervisor, payment);
    await marketplace.connect(client).raiseDispute(1);
    const workerBefore = await ethers.provider.getBalance(worker.address);
    const ownerBefore  = await ethers.provider.getBalance(owner.address);
    const tx = await marketplace.connect(owner).resolveDispute(1, true);
    const receipt = await tx.wait();
    const gasCost = receipt.gasUsed * tx.gasPrice;
    const workerAfter = await ethers.provider.getBalance(worker.address);
    const ownerAfter  = await ethers.provider.getBalance(owner.address);
    const expectedFee    = (payment * 200n) / 10_000n;
    const expectedPayout = payment - expectedFee;
    expect(workerAfter - workerBefore).to.equal(expectedPayout);
    const ownerNet = ownerAfter - ownerBefore + gasCost;
    expect(ownerNet).to.be.closeTo(expectedFee, ethers.parseEther("0.001"));
  });
});
