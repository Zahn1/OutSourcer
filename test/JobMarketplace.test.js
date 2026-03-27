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
    expect(job.status).to.equal(0n);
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
    expect(job.status).to.equal(5n);
  });

  it("Should lock funds on dispute", async function () {
    const { marketplace, client, worker, supervisor, payment } = await loadFixture(deployFixture);
    await fullSetup(marketplace, client, worker, supervisor, payment);
    await marketplace.connect(client).raiseDispute(1);
    const job = await marketplace.getJob(1);
    expect(job.status).to.equal(6n);
  });

  it("Should block client from accepting own job", async function () {
    const { marketplace, client, payment } = await loadFixture(deployFixture);
    await marketplace.connect(client).registerWorker("Me", "Dev", 0, "None");
    await marketplace.connect(client).postJob("My Job", "Desc", "Dev", 0, { value: payment });
    await expect(marketplace.connect(client).acceptJob(1)).to.be.revertedWith("You can't accept your own job");
  });
});
