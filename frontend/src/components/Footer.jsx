export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div>
            <div className="footer-logo">⛓ ChainWork</div>
            <p className="footer-desc">The trustless freelance marketplace. Secure escrow payments, on-chain reputation, zero intermediaries.</p>
          </div>
          {[
            { title:'For Clients',     links:['Post a Job','Find Talent','How It Works','Pricing'] },
            { title:'For Freelancers', links:['Find Work','Create Profile','Success Stories','Community'] },
            { title:'Resources',       links:['Documentation','Smart Contracts','GitHub','Blog'] },
          ].map(col => (
            <div key={col.title}>
              <div className="footer-col-title">{col.title}</div>
              {col.links.map(l => <div key={l} className="footer-link">{l}</div>)}
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span style={{ fontSize:13, color:'var(--t2)' }}>© 2026 ChainWork — CCS4711 Blockchain Assignment</span>
          <span style={{ fontSize:12, color:'var(--t3)', fontFamily:'var(--fm)' }}>Built on Ethereum · Powered by Solidity</span>
        </div>
      </div>
    </footer>
  );
}
