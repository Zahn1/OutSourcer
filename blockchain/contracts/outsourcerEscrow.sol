// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title WorkRateEscrow
 * @dev Decentralized escrow contract for freelance job marketplace
 */
contract WorkRateEscrow {
    // Enums
    enum JobStatus {
        Created,    // Job created but not funded
        Funded,     // Job funded and ready for work
        Submitted,  // Work submitted by worker
        Completed,  // Work approved, payment released
        Cancelled   // Job cancelled by client
    }

    // Structs
    struct Job {
        uint256 jobId;
        address payable client;
        address payable worker;
        uint256 payment;
        uint256 deadline;
        JobStatus status;
        string title;
        string description;
        string workSubmission;
    }

    // State variables
    uint256 private nextJobId = 1;
    mapping(uint256 => Job) public jobs;
    
    // Events
    event JobCreated(
        uint256 indexed jobId,
        address indexed client,
        address indexed worker,
        uint256 payment,
        uint256 deadline,
        string title
    );
    event JobFunded(uint256 indexed jobId, uint256 amount);
    event WorkSubmitted(uint256 indexed jobId, string submission);
    event WorkApproved(uint256 indexed jobId, uint256 amount);
    event WithdrawalAfterDeadline(uint256 indexed jobId, address indexed worker);
    event JobCancelled(uint256 indexed jobId);

    // Modifiers
    modifier onlyClient(uint256 jobId) {
        require(msg.sender == jobs[jobId].client, "Only client can call this function");
        _;
    }

    modifier onlyWorker(uint256 jobId) {
        require(msg.sender == jobs[jobId].worker, "Only worker can call this function");
        _;
    }

    modifier validJobId(uint256 jobId) {
        require(jobId > 0 && jobId < nextJobId, "Invalid job ID");
        _;
    }

    modifier correctStatus(uint256 jobId, JobStatus expectedStatus) {
        require(jobs[jobId].status == expectedStatus, "Invalid job status for this action");
        _;
    }

    /**
     * @dev Create a new job listing
     * @param worker Address of the worker
     * @param deadline Timestamp when work must be submitted
     * @param title Job title
     * @param description Job description
     */
    function createJob(
        address payable worker,
        uint256 deadline,
        string memory title,
        string memory description
    ) external returns (uint256) {
        require(worker != address(0), "Worker address cannot be zero");
        require(deadline > block.timestamp, "Deadline must be in the future");
        require(bytes(title).length > 0, "Title cannot be empty");
        
        uint256 jobId = nextJobId++;
        
        Job storage job = jobs[jobId];
        job.jobId = jobId;
        job.client = payable(msg.sender);
        job.worker = worker;
        job.payment = 0;
        job.deadline = deadline;
        job.status = JobStatus.Created;
        job.title = title;
        job.description = description;
        
        emit JobCreated(jobId, msg.sender, worker, 0, deadline, title);
        
        return jobId;
    }

    /**
     * @dev Fund an existing job
     * @param jobId ID of the job to fund
     */
    function fundJob(uint256 jobId) 
        external 
        payable 
        validJobId(jobId)
        onlyClient(jobId)
        correctStatus(jobId, JobStatus.Created)
    {
        require(msg.value > 0, "Payment must be greater than 0");
        
        Job storage job = jobs[jobId];
        job.payment = msg.value;
        job.status = JobStatus.Funded;
        
        emit JobFunded(jobId, msg.value);
    }

    /**
     * @dev Submit work for a job
     * @param jobId ID of the job
     * @param submission Work submission details
     */
    function submitWork(uint256 jobId, string memory submission) 
        external 
        validJobId(jobId)
        onlyWorker(jobId)
        correctStatus(jobId, JobStatus.Funded)
    {
        require(block.timestamp <= jobs[jobId].deadline, "Deadline has passed");
        require(bytes(submission).length > 0, "Submission cannot be empty");
        
        Job storage job = jobs[jobId];
        job.workSubmission = submission;
        job.status = JobStatus.Submitted;
        
        emit WorkSubmitted(jobId, submission);
    }

    /**
     * @dev Approve work and release payment to worker
     * @param jobId ID of the job
     */
    function approveWork(uint256 jobId) 
        external 
        validJobId(jobId)
        onlyClient(jobId)
        correctStatus(jobId, JobStatus.Submitted)
    {
        Job storage job = jobs[jobId];
        uint256 payment = job.payment;
        
        job.status = JobStatus.Completed;
        
        // Transfer payment to worker
        (bool success, ) = job.worker.call{value: payment}("");
        require(success, "Payment transfer failed");
        
        emit WorkApproved(jobId, payment);
    }

    /**
     * @dev Allow worker to withdraw funds if client doesn't approve after deadline
     * @param jobId ID of the job
     */
    function withdrawAfterDeadline(uint256 jobId) 
        external 
        validJobId(jobId)
        onlyWorker(jobId)
    {
        Job storage job = jobs[jobId];
        
        require(job.status == JobStatus.Submitted, "Job must be in Submitted state");
        require(block.timestamp > job.deadline, "Deadline has not passed yet");
        
        uint256 payment = job.payment;
        job.status = JobStatus.Completed;
        
        // Transfer payment to worker
        (bool success, ) = job.worker.call{value: payment}("");
        require(success, "Payment transfer failed");
        
        emit WithdrawalAfterDeadline(jobId, job.worker);
    }

    /**
     * @dev Get job details
     * @param jobId ID of the job
     * @return Job struct
     */
    function getJob(uint256 jobId) 
        external 
        view 
        validJobId(jobId)
        returns (Job memory)
    {
        return jobs[jobId];
    }

    /**
     * @dev Get total number of jobs created
     * @return Total job count
     */
    function getJobCount() external view returns (uint256) {
        return nextJobId - 1;
    }

    /**
     * @dev Get jobs by range (for pagination)
     * @param start Starting index
     * @param count Number of jobs to return
     * @return Array of Job structs
     */
    function getJobsByRange(uint256 start, uint256 count) 
        external 
        view 
        returns (Job[] memory) 
    {
        uint256 totalJobs = nextJobId - 1;
        
        if (start >= totalJobs) {
            return new Job[](0);
        }
        
        uint256 end = start + count;
        if (end > totalJobs) {
            end = totalJobs;
        }
        
        Job[] memory result = new Job[](end - start);
        for (uint256 i = start; i < end; i++) {
            result[i - start] = jobs[i + 1]; // jobIds start at 1
        }
        
        return result;
    }
}