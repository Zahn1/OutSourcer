const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("WorkRateEscrow", function () {
  let WorkRateEscrow;
  let workRateEscrow;
  let client;
  let worker;
  let otherAccount;
  
  const jobTitle = "Build a DApp";
  const jobDescription = "Create a decentralized application";
  const paymentAmount = ethers.parseEther("1.0");
  const deadlineInSeconds = 7 * 24 * 60 * 60; // 7 days

  beforeEach(async function () {
    // Get signers
    [client, worker, otherAccount] = await ethers.getSigners();
    
    // Deploy contract
    WorkRateEscrow = await ethers.getContractFactory("WorkRateEscrow");
    workRateEscrow = await WorkRateEscrow.deploy();
    await workRateEscrow.waitForDeployment();
  });

  describe("Job Creation", function () {
    it("Should create a job with correct parameters", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      
      // Get jobId from event
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      const job = await workRateEscrow.getJob(jobId);
      
      expect(job.client).to.equal(client.address);
      expect(job.worker).to.equal(worker.address);
      expect(job.payment).to.equal(0);
      expect(job.deadline).to.equal(deadline);
      expect(job.status).to.equal(0); // Created
      expect(job.title).to.equal(jobTitle);
      expect(job.description).to.equal(jobDescription);
    });

    it("Should fail if worker address is zero", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      
      await expect(
        workRateEscrow.connect(client).createJob(
          ethers.ZeroAddress,
          deadline,
          jobTitle,
          jobDescription
        )
      ).to.be.revertedWith("Worker address cannot be zero");
    });

    it("Should fail if deadline is in the past", async function () {
      const deadline = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
      
      await expect(
        workRateEscrow.connect(client).createJob(
          worker.address,
          deadline,
          jobTitle,
          jobDescription
        )
      ).to.be.revertedWith("Deadline must be in the future");
    });
  });

  describe("Job Funding", function () {
    it("Should fund a job correctly", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      await workRateEscrow.connect(client).fundJob(jobId, {
        value: paymentAmount
      });
      
      const job = await workRateEscrow.getJob(jobId);
      expect(job.payment).to.equal(paymentAmount);
      expect(job.status).to.equal(1); // Funded
    });

    it("Should fail if non-client tries to fund", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      await expect(
        workRateEscrow.connect(worker).fundJob(jobId, {
          value: paymentAmount
        })
      ).to.be.revertedWith("Only client can call this function");
    });
  });

  describe("Work Submission", function () {
    it("Should allow worker to submit work", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      const submission = "Here is my completed work";
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      await workRateEscrow.connect(client).fundJob(jobId, {
        value: paymentAmount
      });
      
      await workRateEscrow.connect(worker).submitWork(jobId, submission);
      
      const job = await workRateEscrow.getJob(jobId);
      expect(job.workSubmission).to.equal(submission);
      expect(job.status).to.equal(2); // Submitted
    });

    it("Should fail if non-worker tries to submit", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      const submission = "Here is my completed work";
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      await workRateEscrow.connect(client).fundJob(jobId, {
        value: paymentAmount
      });
      
      await expect(
        workRateEscrow.connect(otherAccount).submitWork(jobId, submission)
      ).to.be.revertedWith("Only worker can call this function");
    });
  });

  describe("Work Approval and Payment", function () {
    it("Should release payment to worker on approval", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      const submission = "Here is my completed work";
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      await workRateEscrow.connect(client).fundJob(jobId, {
        value: paymentAmount
      });
      
      await workRateEscrow.connect(worker).submitWork(jobId, submission);
      
      const workerBalanceBefore = await ethers.provider.getBalance(worker.address);
      
      await workRateEscrow.connect(client).approveWork(jobId);
      
      const workerBalanceAfter = await ethers.provider.getBalance(worker.address);
      expect(workerBalanceAfter - workerBalanceBefore).to.equal(paymentAmount);
      
      const job = await workRateEscrow.getJob(jobId);
      expect(job.status).to.equal(3); // Completed
    });

    it("Should fail if non-client tries to approve", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      const submission = "Here is my completed work";
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      await workRateEscrow.connect(client).fundJob(jobId, {
        value: paymentAmount
      });
      
      await workRateEscrow.connect(worker).submitWork(jobId, submission);
      
      await expect(
        workRateEscrow.connect(worker).approveWork(jobId)
      ).to.be.revertedWith("Only client can call this function");
    });
  });

  describe("Withdrawal After Deadline", function () {
    it("Should allow worker to withdraw after deadline", async function () {
      const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
      const submission = "Here is my completed work";
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      await workRateEscrow.connect(client).fundJob(jobId, {
        value: paymentAmount
      });
      
      await workRateEscrow.connect(worker).submitWork(jobId, submission);
      
      // Increase time to pass deadline
      await ethers.provider.send("evm_increaseTime", [7200]); // 2 hours
      await ethers.provider.send("evm_mine");
      
      const workerBalanceBefore = await ethers.provider.getBalance(worker.address);
      
      await workRateEscrow.connect(worker).withdrawAfterDeadline(jobId);
      
      const workerBalanceAfter = await ethers.provider.getBalance(worker.address);
      expect(workerBalanceAfter - workerBalanceBefore).to.equal(paymentAmount);
      
      const job = await workRateEscrow.getJob(jobId);
      expect(job.status).to.equal(3); // Completed
    });

    it("Should fail if deadline hasn't passed", async function () {
      const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
      const submission = "Here is my completed work";
      
      const tx = await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      const receipt = await tx.wait();
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === "JobCreated"
      );
      const jobId = event.args[0];
      
      await workRateEscrow.connect(client).fundJob(jobId, {
        value: paymentAmount
      });
      
      await workRateEscrow.connect(worker).submitWork(jobId, submission);
      
      await expect(
        workRateEscrow.connect(worker).withdrawAfterDeadline(jobId)
      ).to.be.revertedWith("Deadline has not passed yet");
    });
  });

  describe("Utility Functions", function () {
    it("Should return correct job count", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      
      await workRateEscrow.connect(client).createJob(
        worker.address,
        deadline,
        jobTitle,
        jobDescription
      );
      
      await workRateEscrow.connect(client).createJob(
        otherAccount.address,
        deadline,
        "Another Job",
        "Description"
      );
      
      const count = await workRateEscrow.getJobCount();
      expect(count).to.equal(2);
    });

    it("Should return jobs by range", async function () {
      const deadline = Math.floor(Date.now() / 1000) + deadlineInSeconds;
      
      for (let i = 0; i < 5; i++) {
        await workRateEscrow.connect(client).createJob(
          worker.address,
          deadline,
          `Job ${i}`,
          `Description ${i}`
        );
      }
      
      const jobs = await workRateEscrow.getJobsByRange(0, 3);
      expect(jobs.length).to.equal(3);
      expect(jobs[0].title).to.equal("Job 0");
      expect(jobs[1].title).to.equal("Job 1");
      expect(jobs[2].title).to.equal("Job 2");
    });
  });
});