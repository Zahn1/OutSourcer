// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract JobMarketplace is ReentrancyGuard, Ownable {

    enum JobStatus {
        OPEN,        // 0
        ACCEPTED,    // 1
        IN_PROGRESS, // 2
        COMPLETED,   // 3
        APPROVED,    // 4
        PAID,        // 5
        DISPUTED,    // 6
        CANCELLED    // 7
    }

    enum SkillLevel { BEGINNER, INTERMEDIATE, EXPERT }

    struct Job {
        uint256 id;
        string title;
        string description;
        string requiredSkill;
        SkillLevel requiredLevel;
        uint256 payment;
        address payable client;
        address payable worker;
        address supervisor;
        JobStatus status;
        uint256 createdAt;
        uint256 completedAt;
        bool clientApproved;
        bool supervisorApproved;
        bytes32 jobHash;
    }

    struct WorkerProfile {
        address workerAddress;
        string name;
        string skill;
        SkillLevel level;
        string education;
        uint256 completedJobs;
        uint256 reputation;
        bool isRegistered;
        bool isAvailable;
    }

    uint256 public jobCounter;
    uint256 public constant PLATFORM_FEE_BPS = 200; // 2%

    mapping(uint256 => Job) public jobs;
    mapping(address => WorkerProfile) public workers;
    mapping(address => bool) public registeredSupervisors;
    mapping(uint256 => string[]) private jobProgressLogs;
    mapping(uint256 => address[]) private jobApprovers;

    event JobPosted(uint256 indexed jobId, address indexed client, string title, uint256 payment, bytes32 jobHash);
    event WorkerAccepted(uint256 indexed jobId, address indexed worker);
    event SupervisorAssigned(uint256 indexed jobId, address indexed supervisor);
    event ProgressUpdated(uint256 indexed jobId, address indexed worker, string update);
    event JobCompleted(uint256 indexed jobId, address indexed worker, uint256 timestamp);
    event ApprovalGiven(uint256 indexed jobId, address indexed approver, string role);
    event FundsReleased(uint256 indexed jobId, address indexed worker, uint256 amount);
    event DisputeRaised(uint256 indexed jobId, address indexed raisedBy);
    event DisputeResolved(uint256 indexed jobId, address indexed recipient, uint256 amount);
    event WorkerRegistered(address indexed worker, string skill, string education);
    event SupervisorRegistered(address indexed supervisor);
    event JobCancelled(uint256 indexed jobId, address indexed client, uint256 refund);

    modifier onlyClient(uint256 jobId) {
        require(msg.sender == jobs[jobId].client, "Not the client");
        _;
    }

    modifier onlyWorker(uint256 jobId) {
        require(msg.sender == jobs[jobId].worker, "Not the worker");
        _;
    }

    modifier onlySupervisor(uint256 jobId) {
        require(msg.sender == jobs[jobId].supervisor, "Not the supervisor");
        _;
    }

    modifier jobExists(uint256 jobId) {
        require(jobId > 0 && jobId <= jobCounter, "Job does not exist");
        _;
    }

    modifier inStatus(uint256 jobId, JobStatus expected) {
        require(jobs[jobId].status == expected, "Wrong job status");
        _;
    }

    constructor() Ownable(msg.sender) {
        jobCounter = 0;
    }

    function registerWorker(
        string calldata _name,
        string calldata _skill,
        SkillLevel _level,
        string calldata _education
    ) external {
        require(!workers[msg.sender].isRegistered, "Already registered");
        require(bytes(_name).length > 0, "Name is required");
        require(bytes(_skill).length > 0, "Skill is required");

        workers[msg.sender] = WorkerProfile({
            workerAddress: msg.sender,
            name: _name,
            skill: _skill,
            level: _level,
            education: _education,
            completedJobs: 0,
            reputation: 50,
            isRegistered: true,
            isAvailable: true
        });

        emit WorkerRegistered(msg.sender, _skill, _education);
    }

    function registerSupervisor(address _supervisor) external onlyOwner {
        require(_supervisor != address(0), "Invalid address");
        registeredSupervisors[_supervisor] = true;
        emit SupervisorRegistered(_supervisor);
    }

    /**
     * @notice Post a job and lock ETH in escrow.
     * @dev keccak256 hash provides a cryptographic integrity fingerprint
     *      verifiable via verifyJobHash() — core cryptography requirement.
     */
    function postJob(
        string calldata _title,
        string calldata _description,
        string calldata _requiredSkill,
        SkillLevel _level
    ) external payable nonReentrant {
        require(msg.value > 0, "Must send ETH as payment");
        require(bytes(_title).length > 0, "Title required");

        jobCounter++;

        bytes32 jobHash = keccak256(abi.encodePacked(
            jobCounter, _title, _description, msg.sender, block.timestamp
        ));

        jobs[jobCounter] = Job({
            id: jobCounter,
            title: _title,
            description: _description,
            requiredSkill: _requiredSkill,
            requiredLevel: _level,
            payment: msg.value,
            client: payable(msg.sender),
            worker: payable(address(0)),
            supervisor: address(0),
            status: JobStatus.OPEN,
            createdAt: block.timestamp,
            completedAt: 0,
            clientApproved: false,
            supervisorApproved: false,
            jobHash: jobHash
        });

        emit JobPosted(jobCounter, msg.sender, _title, msg.value, jobHash);
    }

    function acceptJob(uint256 jobId)
        external
        jobExists(jobId)
        inStatus(jobId, JobStatus.OPEN)
    {
        require(workers[msg.sender].isRegistered, "Must be a registered worker");
        require(msg.sender != jobs[jobId].client, "You can't accept your own job");
        require(workers[msg.sender].isAvailable, "You are already on a job");

        jobs[jobId].worker = payable(msg.sender);
        jobs[jobId].status = JobStatus.ACCEPTED;
        workers[msg.sender].isAvailable = false;

        emit WorkerAccepted(jobId, msg.sender);
    }

    function assignSupervisor(uint256 jobId, address _supervisor)
        external
        jobExists(jobId)
        onlyClient(jobId)
        inStatus(jobId, JobStatus.ACCEPTED)
    {
        require(registeredSupervisors[_supervisor], "Not a registered supervisor");
        require(_supervisor != jobs[jobId].client, "Client can't supervise own job");
        require(_supervisor != jobs[jobId].worker, "Worker can't supervise own job");

        jobs[jobId].supervisor = _supervisor;
        jobs[jobId].status = JobStatus.IN_PROGRESS;

        emit SupervisorAssigned(jobId, _supervisor);
    }

    function updateProgress(uint256 jobId, string calldata _update)
        external
        jobExists(jobId)
        onlyWorker(jobId)
        inStatus(jobId, JobStatus.IN_PROGRESS)
    {
        require(bytes(_update).length > 0, "Update cannot be empty");
        jobProgressLogs[jobId].push(_update);
        emit ProgressUpdated(jobId, msg.sender, _update);
    }

    function markComplete(uint256 jobId)
        external
        jobExists(jobId)
        onlyWorker(jobId)
        inStatus(jobId, JobStatus.IN_PROGRESS)
    {
        jobs[jobId].status = JobStatus.COMPLETED;
        jobs[jobId].completedAt = block.timestamp;
        emit JobCompleted(jobId, msg.sender, block.timestamp);
    }

    function clientApprove(uint256 jobId)
        external
        jobExists(jobId)
        onlyClient(jobId)
        inStatus(jobId, JobStatus.COMPLETED)
    {
        require(!jobs[jobId].clientApproved, "Already approved");
        jobs[jobId].clientApproved = true;
        jobApprovers[jobId].push(msg.sender);
        emit ApprovalGiven(jobId, msg.sender, "CLIENT");
        _tryReleaseFunds(jobId);
    }

    function supervisorApprove(uint256 jobId)
        external
        jobExists(jobId)
        onlySupervisor(jobId)
        inStatus(jobId, JobStatus.COMPLETED)
    {
        require(!jobs[jobId].supervisorApproved, "Already approved");
        jobs[jobId].supervisorApproved = true;
        jobApprovers[jobId].push(msg.sender);
        emit ApprovalGiven(jobId, msg.sender, "SUPERVISOR");
        _tryReleaseFunds(jobId);
    }

    /**
     * @dev Checks-Effects-Interactions: state updated BEFORE transfers
     *      to prevent reentrancy attacks.
     */
    function _tryReleaseFunds(uint256 jobId) internal {
        Job storage job = jobs[jobId];
        if (!job.clientApproved || !job.supervisorApproved) return;

        // EFFECTS first
        job.status = JobStatus.PAID;
        workers[job.worker].completedJobs++;
        workers[job.worker].isAvailable = true;
        if (workers[job.worker].reputation < 95) {
            workers[job.worker].reputation += 5;
        }

        uint256 fee = (job.payment * PLATFORM_FEE_BPS) / 10_000;
        uint256 workerPayout = job.payment - fee;

        // INTERACTIONS last
        job.worker.transfer(workerPayout);
        payable(owner()).transfer(fee);

        emit FundsReleased(jobId, job.worker, workerPayout);
    }

    function raiseDispute(uint256 jobId) external jobExists(jobId) {
        Job storage job = jobs[jobId];
        require(msg.sender == job.client || msg.sender == job.worker, "Only client or worker can dispute");
        require(job.status == JobStatus.IN_PROGRESS || job.status == JobStatus.COMPLETED, "Can't dispute at this stage");
        job.status = JobStatus.DISPUTED;
        emit DisputeRaised(jobId, msg.sender);
    }

    /**
     * @dev Platform fee deducted consistently on dispute resolution,
     *      matching _tryReleaseFunds behaviour.
     */
    function resolveDispute(uint256 jobId, bool favorWorker)
        external jobExists(jobId) onlyOwner inStatus(jobId, JobStatus.DISPUTED)
    {
        Job storage job = jobs[jobId];

        // EFFECTS first
        job.status = JobStatus.PAID;
        workers[job.worker].isAvailable = true;

        uint256 fee = (job.payment * PLATFORM_FEE_BPS) / 10_000;
        uint256 recipientAmount = job.payment - fee;
        address payable recipient = favorWorker ? job.worker : job.client;

        // INTERACTIONS last
        recipient.transfer(recipientAmount);
        payable(owner()).transfer(fee);

        emit DisputeResolved(jobId, recipient, recipientAmount);
    }

    /**
     * @dev Status correctly set to CANCELLED (not PAID).
     */
    function cancelJob(uint256 jobId)
        external jobExists(jobId) onlyClient(jobId) inStatus(jobId, JobStatus.OPEN)
    {
        uint256 refund = jobs[jobId].payment;
        jobs[jobId].payment = 0;
        jobs[jobId].status = JobStatus.CANCELLED;
        jobs[jobId].client.transfer(refund);
        emit JobCancelled(jobId, msg.sender, refund);
    }

    // ── View functions (zero gas for external callers) ──────────────────────

    function getJob(uint256 jobId) external view jobExists(jobId) returns (Job memory) {
        return jobs[jobId];
    }

    function getProgressLogs(uint256 jobId) external view returns (string[] memory) {
        return jobProgressLogs[jobId];
    }

    function getWorkerProfile(address workerAddr) external view returns (WorkerProfile memory) {
        return workers[workerAddr];
    }

    function getTotalJobs() external view returns (uint256) {
        return jobCounter;
    }

    function verifyJobHash(uint256 jobId, bytes32 expectedHash) external view returns (bool) {
        return jobs[jobId].jobHash == expectedHash;
    }
}
