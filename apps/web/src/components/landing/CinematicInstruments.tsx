'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Globe,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';

/* ==========================================================================
   1. Interactive Live Telemetry & Oscilloscope Instrument (Chapter 4)
   ========================================================================== */
const SITES = [
  {
    id: 'clientsite',
    domain: 'demo.clientsite.in',
    region: 'BOM · FRA · IAD',
    uptime: '99.984%',
    p50: 78,
    p95: 184,
    sslDays: 68,
    sslTotal: 90,
    cipher: 'TLS_AES_256_GCM_SHA384',
    issuer: "Let's Encrypt E5",
    wave: [92, 88, 95, 102, 84, 79, 86, 118, 94, 82, 76, 81, 145, 184, 112, 88, 79, 82, 78, 84, 91, 85, 79, 76],
    bars: [
      1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,
      1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,1,1,1,1,1,1,
    ],
  },
  {
    id: 'northstar',
    domain: 'api.northstar.io',
    region: 'FRA · SIN · NRT',
    uptime: '99.997%',
    p50: 41,
    p95: 92,
    sslDays: 142,
    sslTotal: 180,
    cipher: 'TLS_CHACHA20_POLY1305',
    issuer: 'DigiCert Global G2',
    wave: [44, 42, 46, 39, 41, 48, 45, 52, 43, 40, 38, 42, 49, 64, 51, 44, 41, 39, 43, 45, 42, 40, 39, 41],
    bars: [
      1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,
      1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,
    ],
  },
  {
    id: 'atelier',
    domain: 'checkout.atelier.co',
    region: 'JFK · LHR · SYD',
    uptime: '99.952%',
    p50: 112,
    p95: 248,
    sslDays: 29,
    sslTotal: 90,
    cipher: 'TLS_AES_256_GCM_SHA384',
    issuer: 'Cloudflare Universal',
    wave: [118, 124, 115, 142, 168, 129, 114, 110, 122, 134, 198, 248, 176, 132, 118, 112, 115, 121, 116, 109, 114, 119, 112, 108],
    bars: [
      1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,
      1,1,1,3,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,
    ],
  },
];

export function TelemetryInstrument() {
  const [siteId, setSiteId] = useState(SITES[0].id);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const site = SITES.find((s) => s.id === siteId) ?? SITES[0];

  // Build SVG path from latency samples
  const maxVal = Math.max(...site.wave, 260);
  const points = site.wave.map((val, idx) => {
    const x = (idx / (site.wave.length - 1)) * 520;
    const y = 132 - (val / maxVal) * 108;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePath = `M ${points.join(' L ')}`;
  const areaPath = `${linePath} L 520,140 L 0,140 Z`;

  // Circular SSL gauge math
  const sslRatio = Math.min(1, site.sslDays / site.sslTotal);
  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference * (1 - sslRatio);
  const sslColor = site.sslDays < 35 ? '#f97316' : '#22c55e';

  return (
    <div className="aw-instrument">
      {/* Instrument Header Bar */}
      <div className="aw-inst-header">
        <div className="aw-inst-tabs" role="tablist" aria-label="Select monitored endpoint">
          {SITES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={siteId === s.id}
              className={`aw-inst-tab ${siteId === s.id ? 'active' : ''}`}
              onClick={() => {
                setSiteId(s.id);
                setHoveredBar(null);
              }}
            >
              <span className="aw-led green" />
              <span>{s.domain}</span>
            </button>
          ))}
        </div>
        <div className="aw-inst-meta">
          <span className="aw-mono-tag">NODES: {site.region}</span>
          <span className="aw-mono-tag accent">30S CADENCE</span>
        </div>
      </div>

      {/* Main Oscilloscope + SSL Ring Split */}
      <div className="aw-inst-body">
        {/* Left: Oscilloscope Latency + 48-Day LED Matrix */}
        <div className="aw-inst-main">
          <div className="aw-inst-kpi-row">
            <div>
              <div className="aw-micro-lbl">30-DAY AVAILABILITY</div>
              <div className="aw-big-metric green">{site.uptime}</div>
            </div>
            <div>
              <div className="aw-micro-lbl">MEDIAN P50</div>
              <div className="aw-big-metric">{site.p50}<span className="aw-unit">ms</span></div>
            </div>
            <div>
              <div className="aw-micro-lbl">TAIL P95</div>
              <div className="aw-big-metric orange">{site.p95}<span className="aw-unit">ms</span></div>
            </div>
          </div>

          {/* Oscilloscope Waveform */}
          <div className="aw-scope-box">
            <div className="aw-scope-head">
              <span className="aw-micro-lbl">GLOBAL RESPONSE WAVEFORM (24H)</span>
              <span className="aw-micro-lbl" style={{ color: '#22c55e' }}>● STREAMING</span>
            </div>
            <svg viewBox="0 0 520 144" className="aw-scope-svg" preserveAspectRatio="none">
              <defs>
                <linearGradient id="awScopeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Horizontal subtle grid */}
              <line x1="0" y1="35" x2="520" y2="35" stroke="rgba(245,242,235,0.06)" strokeDasharray="3 4" />
              <line x1="0" y1="75" x2="520" y2="75" stroke="rgba(245,242,235,0.06)" strokeDasharray="3 4" />
              <line x1="0" y1="115" x2="520" y2="115" stroke="rgba(245,242,235,0.06)" strokeDasharray="3 4" />
              <path d={areaPath} fill="url(#awScopeGrad)" />
              <path d={linePath} fill="none" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="520" cy={points[points.length - 1].split(',')[1]} r="4" fill="#fb923c" />
            </svg>
          </div>

          {/* 48-Day Tactile LED Availability Strip */}
          <div className="aw-led-section">
            <div className="aw-scope-head" style={{ marginBottom: '10px' }}>
              <span className="aw-micro-lbl">48-DAY AVAILABILITY MATRIX</span>
              <span className="aw-micro-lbl" style={{ color: 'var(--warm-white)' }}>
                {hoveredBar !== null
                  ? `DAY -${48 - hoveredBar}: ${site.bars[hoveredBar] === 1 ? '100.00% OK' : site.bars[hoveredBar] === 2 ? '99.82% ELEVATED' : '99.10% RECOVERED'}`
                  : 'HOVER ANY BAR TO INSPECT'}
              </span>
            </div>
            <div className="aw-led-matrix">
              {site.bars.map((status, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Day ${48 - idx} status`}
                  className={`aw-led-bar ${status === 2 ? 'warn' : status === 3 ? 'down' : ''} ${hoveredBar === idx ? 'hovered' : ''}`}
                  onMouseEnter={() => setHoveredBar(idx)}
                  onFocus={() => setHoveredBar(idx)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right: Orbital TLS / SSL Certificate Gauge */}
        <div className="aw-inst-ssl">
          <div className="aw-scope-head" style={{ marginBottom: '18px' }}>
            <span className="aw-micro-lbl">TLS / SSL CERTIFICATE</span>
            <Lock size={14} color={sslColor} />
          </div>

          <div className="aw-ring-wrap">
            <svg width="144" height="144" viewBox="0 0 128 128">
              <circle cx="64" cy="64" r="52" fill="none" stroke="rgba(245,242,235,0.08)" strokeWidth="7" />
              <circle
                cx="64"
                cy="64"
                r="52"
                fill="none"
                stroke={sslColor}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 64 64)"
                style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.16,1,0.3,1), stroke 0.3s ease' }}
              />
            </svg>
            <div className="aw-ring-center">
              <span className="aw-ring-num">{site.sslDays}</span>
              <span className="aw-ring-unit">DAYS LEFT</span>
            </div>
          </div>

          <div className="aw-ssl-specs">
            <div className="aw-spec-row">
              <span>Issuer</span>
              <strong>{site.issuer}</strong>
            </div>
            <div className="aw-spec-row">
              <span>Cipher Suite</span>
              <strong>{site.cipher}</strong>
            </div>
            <div className="aw-spec-row">
              <span>OCSP Stapling</span>
              <strong style={{ color: '#22c55e' }}>ACTIVE · VALID</strong>
            </div>
            <div className="aw-spec-row">
              <span>Expiry Alerts</span>
              <strong>30d · 14d · 7d</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   2. Interactive Live Security Protocol Inspector (Chapter 5)
   ========================================================================== */
const PROBE_STEPS = [
  { id: 'dns', stage: 'DNSSEC', detail: 'A 104.21.48.192 · CAA letsencrypt.org', latency: '11ms', status: 'SIGNED' },
  { id: 'redir', stage: 'REDIRECT', detail: 'http://demo.clientsite.in → 301 → https://', latency: '18ms', status: 'CANONICAL' },
  { id: 'tls', stage: 'TLS 1.3', detail: 'ECDSA P-256 · Full chain verified', latency: '29ms', status: 'A+ GRADE' },
  { id: 'headers', stage: 'HEADERS', detail: 'HSTS max-age=31536000 · CSP · XFO DENY', latency: '4ms', status: 'HARDENED' },
  { id: 'ssrf', stage: 'EGRESS', detail: '169.254.169.254 / RFC1918 blocked in sandbox', latency: '0ms', status: 'ZERO-TRUST' },
];

export function SecurityProtocolTheater() {
  const [running, setRunning] = useState(false);
  const [completedCount, setCompletedCount] = useState(PROBE_STEPS.length);

  const runLiveProbe = () => {
    setRunning(true);
    setCompletedCount(0);
  };

  useEffect(() => {
    if (!running) return;
    if (completedCount >= PROBE_STEPS.length) {
      setRunning(false);
      return;
    }
    const t = window.setTimeout(() => {
      setCompletedCount((c) => c + 1);
    }, 340);
    return () => window.clearTimeout(t);
  }, [running, completedCount]);

  return (
    <div className="aw-sec-theater">
      <div className="aw-sec-theater-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Terminal size={15} color="#f97316" />
          <span className="aw-mono-tag" style={{ color: 'var(--warm-white)' }}>
            sitereliant probe --target https://demo.clientsite.in --audit=full
          </span>
        </div>
        <button type="button" className="aw-run-btn" onClick={runLiveProbe} disabled={running}>
          <RefreshCw size={13} className={running ? 'aw-spin' : ''} />
          <span>{running ? 'Probing...' : 'Run Security Audit'}</span>
        </button>
      </div>

      <div className="aw-sec-theater-grid">
        {/* Left: Waterfall Trace */}
        <div className="aw-waterfall">
          {PROBE_STEPS.map((step, i) => {
            const done = i < completedCount;
            const active = running && i === completedCount;
            return (
              <div
                key={step.id}
                className={`aw-waterfall-row ${done ? 'done' : active ? 'active' : 'pending'}`}
              >
                <div className="aw-wf-stage">
                  <span className={`aw-wf-dot ${done ? 'done' : active ? 'active' : ''}`} />
                  <span>{step.stage}</span>
                </div>
                <div className="aw-wf-detail">{step.detail}</div>
                <div className="aw-wf-latency">{done ? step.latency : active ? '...' : '—'}</div>
                <div className="aw-wf-badge">{done ? step.status : active ? 'SCANNING' : 'QUEUED'}</div>
              </div>
            );
          })}
        </div>

        {/* Right: Security Score & Vault Summary */}
        <div className="aw-sec-scorecard">
          <div className="aw-grade-ring">
            <span className="aw-grade-letter">{completedCount === PROBE_STEPS.length ? 'A+' : '...'}</span>
            <span className="aw-grade-sub">SECURITY POSTURE</span>
          </div>

          <div className="aw-sec-pill-list">
            <div className="aw-sec-pill">
              <ShieldCheck size={15} color="#22c55e" />
              <span>Zero-Trust SSRF Egress Sandbox</span>
            </div>
            <div className="aw-sec-pill">
              <Lock size={15} color="#f97316" />
              <span>AES-256-GCM Credential Vault</span>
            </div>
            <div className="aw-sec-pill">
              <Globe size={15} color="#f5f2eb" />
              <span>Continuous DNS Drift Alerts</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   3. Interactive White-Label Agency Portal Switcher (Chapter 7)
   ========================================================================== */
const AGENCIES = [
  {
    id: 'apex',
    name: 'Apex Digital',
    domain: 'status.apexdigital.co',
    accent: '#f97316',
    sites: 42,
    uptime: '99.99%',
    retainer: '$4,200/mo',
    client: 'Acme Fintech Corp',
  },
  {
    id: 'cloudcraft',
    name: 'CloudCraft Ops',
    domain: 'uptime.cloudcraft.io',
    accent: '#22c55e',
    sites: 68,
    uptime: '99.98%',
    retainer: '$6,850/mo',
    client: 'Lumina Commerce',
  },
  {
    id: 'horizon',
    name: 'Horizon Interactive',
    domain: 'live.horizon.design',
    accent: '#38bdf8',
    sites: 29,
    uptime: '100.0%',
    retainer: '$3,100/mo',
    client: 'Vanguard Mobility',
  },
];

export function AgencyPortalMorph() {
  const [agencyId, setAgencyId] = useState(AGENCIES[0].id);
  const agency = AGENCIES.find((a) => a.id === agencyId) ?? AGENCIES[0];

  return (
    <div className="aw-agency-morph">
      <div className="aw-agency-controls">
        <div className="aw-micro-lbl" style={{ marginBottom: '12px' }}>
          PREVIEW LIVE WHITE-LABEL BRANDING
        </div>
        <div className="aw-agency-selector">
          {AGENCIES.map((ag) => (
            <button
              key={ag.id}
              type="button"
              className={`aw-agency-btn ${agencyId === ag.id ? 'active' : ''}`}
              onClick={() => setAgencyId(ag.id)}
              style={agencyId === ag.id ? { borderColor: ag.accent } : undefined}
            >
              <span className="aw-agency-swatch" style={{ background: ag.accent }} />
              <div style={{ textAlign: 'left' }}>
                <div className="aw-agency-btn-name">{ag.name}</div>
                <div className="aw-agency-btn-domain">{ag.domain}</div>
              </div>
            </button>
          ))}
        </div>
        <p className="aw-agency-copy">
          Your clients never see &ldquo;SiteReliant&rdquo;. They see your custom domain, your logo, your SMTP alerts, and cryptographically verified monthly SLA reports.
        </p>
      </div>

      {/* Live Morphing Client Portal Frame */}
      <div className="aw-portal-preview" style={{ '--portal-accent': agency.accent } as React.CSSProperties}>
        <div className="aw-portal-chrome">
          <div className="aw-dots"><span /><span /><span /></div>
          <div className="aw-portal-url">
            <Lock size={11} color={agency.accent} />
            <span>https://{agency.domain}</span>
          </div>
          <span className="aw-mono-tag" style={{ color: agency.accent }}>WHITE-LABEL</span>
        </div>

        <div className="aw-portal-content">
          <div className="aw-portal-brand-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="aw-portal-mark" style={{ background: agency.accent }}>
                {agency.name.slice(0, 2).toUpperCase()}
              </span>
              <div>
                <div className="aw-portal-title">{agency.name} Status</div>
                <div className="aw-portal-sub">Client Workspace · {agency.client}</div>
              </div>
            </div>
            <span className="aw-portal-ok">
              <CheckCircle2 size={14} color="#22c55e" />
              All Systems Operational
            </span>
          </div>

          <div className="aw-portal-stats">
            <div className="aw-portal-stat">
              <span>Fleet Uptime</span>
              <strong style={{ color: '#22c55e' }}>{agency.uptime}</strong>
            </div>
            <div className="aw-portal-stat">
              <span>Managed Sites</span>
              <strong>{agency.sites}</strong>
            </div>
            <div className="aw-portal-stat">
              <span>Agency Retainer</span>
              <strong style={{ color: agency.accent }}>{agency.retainer}</strong>
            </div>
          </div>

          <div className="aw-portal-report-bar">
            <span>Monthly SLA Proof · Signed PDF &amp; JSON ready for billing review</span>
            <Sparkles size={14} color={agency.accent} />
          </div>
        </div>
      </div>
    </div>
  );
}
