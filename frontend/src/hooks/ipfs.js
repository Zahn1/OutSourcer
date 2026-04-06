const PINATA_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJjMDZjZjIyNy1jMGIzLTRhMDktYjBkYi01ZWZmZmU4YmY5MWEiLCJlbWFpbCI6Im1jaGlwZWdvbXVsZW5nYUBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGluX3BvbGljeSI6eyJyZWdpb25zIjpbeyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJGUkExIn0seyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJOWUMxIn1dLCJ2ZXJzaW9uIjoxfSwibWZhX2VuYWJsZWQiOmZhbHNlLCJzdGF0dXMiOiJBQ1RJVkUifSwiYXV0aGVudGljYXRpb25UeXBlIjoic2NvcGVkS2V5Iiwic2NvcGVkS2V5S2V5IjoiMmEyMDM0M2UxZmZlMzg4NDU5OWQiLCJzY29wZWRLZXlTZWNyZXQiOiIzOGZjYWYwZTIwMjc5ZGYyODk4OTQxNmQyNWYwOWYwNjEwYTNlMjRjM2Y4NGJiYjAzMzFiODZiZGU5OTZhY2YxIiwiZXhwIjoxODA2ODQ2MzYxfQ.zJ0Nhiz__FR4QIuaVkiIBv0sSh5TJpwoS6zkii5UInY';
const GATEWAY = 'https://gateway.pinata.cloud/ipfs';

export async function uploadToIPFS(file, jobId) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('pinataMetadata', JSON.stringify({ name: `outsourcer_job${jobId}_${file.name}` }));
  fd.append('pinataOptions', JSON.stringify({ cidVersion: 1 }));
  const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: { Authorization: `Bearer ${PINATA_JWT}` },
    body: fd,
  });
  if (!res.ok) throw new Error(`Pinata upload failed: ${await res.text()}`);
  const data = await res.json();
  return { cid: data.IpfsHash, url: `${GATEWAY}/${data.IpfsHash}`, name: file.name, size: file.size };
}

export async function uploadFilesToIPFS(files, jobId, onProgress) {
  const results = [];
  for (let i = 0; i < files.length; i++) {
    if (onProgress) onProgress(i + 1, files.length);
    results.push(await uploadToIPFS(files[i], jobId));
  }
  return results;
}

export function formatIPFSLog(uploads) {
  return `EVIDENCE_SUBMITTED:\n${uploads.map(u => `[IPFS] ${u.name} -> ${u.cid}`).join('\n')}`;
}

export function parseIPFSFromLog(logText) {
  return (logText || '').split('\n')
    .map(line => line.match(/\[IPFS\] (.+) -> ([a-zA-Z0-9]+)/))
    .filter(Boolean)
    .map(m => ({ name: m[1], cid: m[2], url: `${GATEWAY}/${m[2]}` }));
}
