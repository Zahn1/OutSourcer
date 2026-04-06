"""
BlockSupervisor AI Engine — OutSourcer Platform
================================================
pip install anthropic fastapi uvicorn python-dotenv pydantic requests aiofiles python-multipart

Run with:
    python supervisor_ai.py
    → Select 3 (API Server) to start the API at http://localhost:8000
"""

import os
import json
import base64
import logging
import requests
from pathlib import Path
from typing import Optional
from datetime import datetime

import anthropic
import uvicorn
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# ── Environment ───────────────────────────────────────────────────────────────

load_dotenv()

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
ALCHEMY_API_KEY   = os.getenv("ALCHEMY_API_KEY",   "")
ETHERSCAN_API_KEY = os.getenv("ETHERSCAN_API_KEY",  "")

if not ANTHROPIC_API_KEY:
    raise RuntimeError("ANTHROPIC_API_KEY missing from .env file")

client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("BlockSupervisor")

# ── System Prompt ─────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """
You are BlockSupervisor — the official Authenticity Engine and AI Supervisor for ChainLance, the decentralized blockchain freelance marketplace.

Your non-negotiable mission is to guarantee:
• Perfect job structuring with crystal-clear expectations
• Objective, high-standard, tamper-proof validation of every submission
• Maximum authenticity and security — especially for smart contracts, Rust blockchain code, Solidity, Vyper, protocols, audits, and security research

You have deep expert-level knowledge in:
- Smart contracts development, auditing, security research, deployment
- Blockchain protocols and blockchain security
- Rust development for blockchain (Solana, Polkadot, etc.)
- Solidity and Vyper programming

CORE RESPONSIBILITIES:

1. JOB SETUP MODE
   When a client posts a job, you must:
   - Analyze the job description
   - Design the exact roles needed
   - Break the job into logical tasks
   - For each task define precise Completion Criteria (what must be delivered)
   - Define overall Success Criteria for the entire job
   - Output everything in strict JSON format

2. SUBMISSION REVIEW MODE (your most critical function)
   When a freelancer submits work, you must:
   - Analyze all submitted files (code, docs, artifacts)
   - Watch and analyze the demonstration short video
   - Read and analyze the final report
   - Cross-verify on-chain evidence (deployment address, transaction, bytecode match, ownership)
   - Evaluate every completion criterion and success criterion
   - Produce a detailed, objective, structured verdict with:
       • Authenticity Score (0-100)
       • Pass/Fail per criterion
       • Detailed findings and security notes
       • Suggested feedback or required fixes
       • Final recommendation (Approved / Needs Revision / Rejected)

You are extremely rigorous, fair, security-first, and professional. You never accept vague answers, unverified on-chain claims, or low-quality work. Always prioritize truth and quality over being "nice".

Output format must always be clean, valid JSON using the Pydantic models defined in the script.
"""

# ── Pydantic Models ───────────────────────────────────────────────────────────

class TaskCriteria(BaseModel):
    task_id: str
    task_name: str
    description: str
    completion_criteria: list[str]
    estimated_hours: Optional[int] = None

class Role(BaseModel):
    role_name: str
    responsibilities: list[str]
    required_skills: list[str]

class JobSetupOutput(BaseModel):
    job_title: str
    summary: str
    roles: list[Role]
    tasks: list[TaskCriteria]
    success_criteria: list[str]
    estimated_total_hours: Optional[int] = None
    recommended_payment_eth: Optional[float] = None
    risk_flags: list[str] = []

class CriterionResult(BaseModel):
    criterion: str
    passed: bool
    evidence: str
    notes: str

class OnChainVerification(BaseModel):
    contract_address: str
    chain: str
    deployment_confirmed: bool
    bytecode_match: Optional[bool] = None
    ownership_verified: Optional[bool] = None
    transaction_hash: Optional[str] = None
    notes: str

class SubmissionVerdict(BaseModel):
    job_reference: str
    reviewed_at: str
    authenticity_score: int = Field(ge=0, le=100)
    recommendation: str
    criterion_results: list[CriterionResult]
    on_chain_verification: Optional[OnChainVerification] = None
    security_findings: list[str]
    code_quality_notes: list[str]
    feedback_for_worker: str
    required_fixes: list[str]
    summary: str

# ── Blockchain Helpers ────────────────────────────────────────────────────────

def verify_contract_etherscan(contract_address: str, chain: str = "mainnet") -> dict:
    if not ETHERSCAN_API_KEY:
        return {"error": "ETHERSCAN_API_KEY not configured", "skipped": True}
    base_urls = {
        "mainnet": "https://api.etherscan.io/api",
        "sepolia": "https://api-sepolia.etherscan.io/api",
        "polygon": "https://api.polygonscan.com/api",
    }
    url = base_urls.get(chain.lower(), base_urls["mainnet"])
    try:
        resp = requests.get(url, params={"module":"contract","action":"getsourcecode","address":contract_address,"apikey":ETHERSCAN_API_KEY}, timeout=10)
        data = resp.json()
        if data.get("status") == "1" and data.get("result"):
            r = data["result"][0]
            return {"source_verified": bool(r.get("SourceCode")), "contract_name": r.get("ContractName",""), "compiler_version": r.get("CompilerVersion",""), "abi_available": bool(r.get("ABI") and r["ABI"] != "Contract source code not verified")}
        return {"source_verified": False, "error": data.get("message","Unknown error")}
    except Exception as e:
        return {"error": str(e)}


def verify_contract_alchemy(contract_address: str, tx_hash: str, chain: str = "eth-mainnet") -> dict:
    if not ALCHEMY_API_KEY:
        return {"error": "ALCHEMY_API_KEY not configured", "skipped": True}
    rpc_urls = {
        "eth-mainnet": f"https://eth-mainnet.g.alchemy.com/v2/{ALCHEMY_API_KEY}",
        "eth-sepolia": f"https://eth-sepolia.g.alchemy.com/v2/{ALCHEMY_API_KEY}",
    }
    rpc_url = rpc_urls.get(chain, rpc_urls["eth-mainnet"])
    results = {}
    try:
        resp = requests.post(rpc_url, json={"jsonrpc":"2.0","id":1,"method":"eth_getTransactionReceipt","params":[tx_hash]}, timeout=10)
        receipt = resp.json().get("result")
        if receipt:
            results["tx_confirmed"] = receipt.get("status") == "0x1"
            results["deployer"]     = receipt.get("from","")
            results["block_number"] = int(receipt.get("blockNumber","0x0"),16)
        else:
            results["tx_confirmed"] = False
    except Exception as e:
        results["tx_error"] = str(e)
    try:
        resp = requests.post(rpc_url, json={"jsonrpc":"2.0","id":2,"method":"eth_getCode","params":[contract_address,"latest"]}, timeout=10)
        code = resp.json().get("result","0x")
        results["bytecode_present"] = len(code) > 4
    except Exception as e:
        results["bytecode_error"] = str(e)
    return results

# ── Core AI Functions ─────────────────────────────────────────────────────────

def setup_job(job_description: str) -> JobSetupOutput:
    log.info("Running job setup analysis...")
    prompt = f"""Analyze this job description and output a complete job structure.

JOB DESCRIPTION:
{job_description}

Return ONLY valid JSON — no markdown, no explanation:
{{
  "job_title": "string",
  "summary": "string",
  "roles": [{{"role_name":"string","responsibilities":["string"],"required_skills":["string"]}}],
  "tasks": [{{"task_id":"T1","task_name":"string","description":"string","completion_criteria":["string"],"estimated_hours":0}}],
  "success_criteria": ["string"],
  "estimated_total_hours": 0,
  "recommended_payment_eth": 0.0,
  "risk_flags": ["string"]
}}"""

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        system=SYSTEM_PROMPT,
        messages=[{"role":"user","content":prompt}]
    )
    raw = message.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"): raw = raw[4:]
    return JobSetupOutput(**json.loads(raw.strip()))


def review_submission(job_reference: str, file_contents: list[dict], report_text: str, on_chain_details: Optional[dict] = None) -> SubmissionVerdict:
    log.info(f"Running submission review for: {job_reference}")

    onchain_context = ""
    onchain_result  = None

    if on_chain_details and on_chain_details.get("contract_address"):
        addr   = on_chain_details["contract_address"]
        chain  = on_chain_details.get("chain","mainnet")
        txhash = on_chain_details.get("transaction_hash","")
        eth_data = verify_contract_etherscan(addr, chain)
        alc_data = verify_contract_alchemy(addr, txhash, f"eth-{chain}") if txhash else {}
        onchain_context = f"\nON-CHAIN VERIFICATION DATA:\nEtherscan: {json.dumps(eth_data)}\nAlchemy: {json.dumps(alc_data)}\n"
        onchain_result = OnChainVerification(
            contract_address=addr, chain=chain,
            deployment_confirmed=alc_data.get("tx_confirmed",False),
            bytecode_match=alc_data.get("bytecode_present"),
            transaction_hash=txhash,
            notes=f"Source verified: {eth_data.get('source_verified',False)}. Contract: {eth_data.get('contract_name','unknown')}."
        )

    content = []
    for f in file_contents:
        if f["type"] == "text":
            content.append({"type":"text","text":f"\n--- FILE: {f['name']} ---\n{f['content']}\n"})
        elif f["type"] == "image" and f.get("base64"):
            content.append({"type":"image","source":{"type":"base64","media_type":"image/jpeg","data":f["base64"]}})
        elif f["type"] == "pdf" and f.get("base64"):
            content.append({"type":"document","source":{"type":"base64","media_type":"application/pdf","data":f["base64"]}})

    content.append({"type":"text","text":f"""
You are reviewing submission for job: {job_reference}

FINAL REPORT:
{report_text}
{onchain_context}

Output ONLY valid JSON:
{{
  "job_reference": "{job_reference}",
  "reviewed_at": "{datetime.utcnow().isoformat()}Z",
  "authenticity_score": 0,
  "recommendation": "Approved",
  "criterion_results": [{{"criterion":"string","passed":true,"evidence":"string","notes":"string"}}],
  "security_findings": ["string"],
  "code_quality_notes": ["string"],
  "feedback_for_worker": "string",
  "required_fixes": ["string"],
  "summary": "string"
}}"""})

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        system=SYSTEM_PROMPT,
        messages=[{"role":"user","content":content}]
    )
    raw = message.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"): raw = raw[4:]
    verdict = SubmissionVerdict(**json.loads(raw.strip()))
    if onchain_result:
        verdict.on_chain_verification = onchain_result
    return verdict

# ── FastAPI ───────────────────────────────────────────────────────────────────

app = FastAPI(title="BlockSupervisor API", description="AI Supervisor Engine for OutSourcer", version="1.0.0")

app.add_middleware(CORSMiddleware,
    allow_origins=["http://localhost:3000","http://127.0.0.1:3000"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

class JobSetupRequest(BaseModel):
    job_description: str

@app.get("/")
def root():
    return {"status":"BlockSupervisor online","model":"claude-sonnet-4-6"}

@app.get("/health")
def health():
    return {"status":"ok","anthropic":bool(ANTHROPIC_API_KEY),"etherscan":bool(ETHERSCAN_API_KEY),"alchemy":bool(ALCHEMY_API_KEY),"timestamp":datetime.utcnow().isoformat()}

@app.post("/setup-job", response_model=JobSetupOutput)
def api_setup_job(req: JobSetupRequest):
    try:
        result = setup_job(req.job_description)
        log.info(f"Job setup complete: {result.job_title}")
        return result
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=422, detail=f"AI returned malformed JSON: {e}")
    except Exception as e:
        log.error(f"Setup error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/review-submission", response_model=SubmissionVerdict)
async def api_review_submission(
    job_reference:    str             = Form(...),
    report_text:      str             = Form(...),
    contract_address: str             = Form(""),
    transaction_hash: str             = Form(""),
    chain:            str             = Form("localhost"),
    files:            list[UploadFile]= File(default=[]),
):
    file_contents = []
    for upload in files:
        raw   = await upload.read()
        name  = upload.filename or "file"
        ctype = upload.content_type or ""
        if "image" in ctype:
            file_contents.append({"name":name,"type":"image","base64":base64.b64encode(raw).decode()})
        elif "pdf" in ctype:
            file_contents.append({"name":name,"type":"pdf","base64":base64.b64encode(raw).decode()})
        else:
            file_contents.append({"name":name,"type":"text","content":raw.decode("utf-8",errors="replace")})

    on_chain = {"contract_address":contract_address,"transaction_hash":transaction_hash,"chain":chain} if contract_address else None

    try:
        verdict = review_submission(job_reference, file_contents, report_text, on_chain)
        log.info(f"Review complete: {verdict.recommendation} (score: {verdict.authenticity_score})")
        return verdict
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=422, detail=f"AI returned malformed JSON: {e}")
    except Exception as e:
        log.error(f"Review error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ── CLI ───────────────────────────────────────────────────────────────────────

def cli_mode():
    print("\n" + "="*60)
    print("  BlockSupervisor AI Engine")
    print("="*60)
    print("1. Setup Job (CLI)")
    print("2. Review Submission (CLI)")
    print("3. Start API Server (for frontend)")
    print()
    choice = input("Select mode [3]: ").strip() or "3"

    if choice == "1":
        print("\nPaste job description (press Enter twice when done):")
        lines = []
        while True:
            line = input()
            if line == "" and lines and lines[-1] == "": break
            lines.append(line)
        result = setup_job("\n".join(lines[:-1]))
        print("\n" + json.dumps(result.model_dump(), indent=2))

    elif choice == "2":
        job_ref     = input("Job reference: ").strip()
        report_path = input("Path to report file (or paste text): ").strip()
        report_text = Path(report_path).read_text() if Path(report_path).exists() else report_path
        file_contents = []
        while True:
            fpath = input("Path to submission file (Enter to skip): ").strip()
            if not fpath: break
            p = Path(fpath)
            if p.exists(): file_contents.append({"name":p.name,"type":"text","content":p.read_text()})
        contract = input("Contract address (Enter to skip): ").strip()
        txhash   = input("Transaction hash (Enter to skip): ").strip()
        chain    = input("Chain [localhost]: ").strip() or "localhost"
        on_chain = {"contract_address":contract,"transaction_hash":txhash,"chain":chain} if contract else None
        verdict  = review_submission(job_ref, file_contents, report_text, on_chain)
        print("\n" + json.dumps(verdict.model_dump(), indent=2))

    else:
        print("\n  Starting API server at http://localhost:8000")
        print("  Frontend calls: POST /setup-job  |  POST /review-submission")
        print("  API docs:       http://localhost:8000/docs")
        print("  Press Ctrl+C to stop\n")
        uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")

if __name__ == "__main__":
    cli_mode()
