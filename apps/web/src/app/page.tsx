'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  Globe,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { IncidentPhase } from '../components/landing/CinematicGlobe';
import '../styles/landing.css';

const CinematicGlobe = dynamic(
  () => import('../components/landing/CinematicGlobe').then((m) => m.CinematicGlobe),
  {
    ssr: false,
    loading: () => (
      <div className="cine-globe-fallback" aria-hidden="true">
        <div className="cine-globe-fallback-orb">
          <div className="cine-globe-fallback-node" />
        </div>
      </div>
    ),
  }
);

const INCIDENT_SEQUENCE: Array<{ phase: IncidentPhase; durationMs: number; label: string }> = [
  { phase: 'healthy', durationMs: 3600, label: 'ALL NODES HEALTHY · SIMULATED DEMO' },
  { phase: 'outage', durationMs: 4200, label: 'OUTAGE DETECTED · SIMULATED DEMO' },
  { phase: 'diagnosing', durationMs: 3400, label: 'DIAGNOSING ROOT CAUSE · SIMULATED DEMO' },
  { phase: 'verifying', durationMs: 3200, label: 'VERIFYING FIX · SIMULATED DEMO' },
  { phase: 'restored', durationMs: 4400, label: 'SERVICE RESTORED · SIMULATED DEMO' },
];

const MONITORED_SITES = [
  {
    id: 'clientsite',
    domain: 'demo.clientsite.in',
    region: 'Mumbai · EU-West · US-East',
    uptime: '99.98%',
    p95: '184 ms',
    sslIssuer: "Let's Encrypt E5 (TLS 1.3)",
    sslDays: 68,
    domainDays: 312,
    bars: [
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3, 1, 1, 1, 1, 1, 1, 1,
    ],
  },
  {
    id: 'northstar',
    domain: 'api.northstar.io',
    region: 'Frankfurt · Singapore · Tokyo',
    uptime: '99.99%',
    p95: '92 ms',
    sslIssuer: 'DigiCert Global G2 (TLS 1.3)',
    sslDays: 142,
    domainDays: 540,
    bars: [
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ],
  },
  {
    id: 'atelier',
    domain: 'checkout.atelier.co',
    region: 'New York · London · Sydney',
    uptime: '99.95%',
    p95: '248 ms',
    sslIssuer: 'Cloudflare Universal (TLS 1.3)',
    sslDays: 29,
    domainDays: 84,
    bars: [
      1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ],
  },
];

export default function LandingPage() {
  const [navScrolled, setNavScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(1); // Start on Outage so visitor sees live action immediately
  const [selectedSiteId, setSelectedSiteId] = useState('clientsite');
  const [consoleTab, setConsoleTab] = useState<'monitors' | 'incidents' | 'journeys'>('monitors');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  const rootRef = useRef<HTMLDivElement>(null);

  const currentStage = INCIDENT_SEQUENCE[phaseIdx];
  const phase = currentStage.phase;
  const activeSite = MONITORED_SITES.find((s) => s.id === selectedSiteId) ?? MONITORED_SITES[0];

  // Live simulated incident loop
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPhaseIdx((prev) => (prev + 1) % INCIDENT_SEQUENCE.length);
    }, currentStage.durationMs);
    return () => window.clearTimeout(timer);
  }, [phaseIdx, currentStage.durationMs]);

  const replayScenario = () => {
    setPhaseIdx(1);
  };

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Lenis Smooth Scroll + GSAP ScrollTrigger cinematic storytelling
  useEffect(() => {
    if (typeof window === 'undefined') return;

    gsap.registerPlugin(ScrollTrigger);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lenis: Lenis | null = null;
    let rafId = 0;

    if (!prefersReducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      lenis.on('scroll', ScrollTrigger.update);

      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    const onScroll = () => {
      setNavScrolled(window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const ctx = gsap.context(() => {
      // Top hairline scroll progress
      gsap.to('.cine-scroll-progress', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.15,
        },
      });

      if (!prefersReducedMotion) {
        // Hero entrance stagger
        gsap.fromTo(
          ['.cine-eyebrow', '.cine-hero-title', '.cine-hero-desc', '.cine-hero-ctas', '.cine-hero-pillars'],
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.1,
            ease: 'power3.out',
            delay: 0.1,
          }
        );

        // Chapter reveal animations
        gsap.utils.toArray<HTMLElement>('.cine-reveal').forEach((el) => {
          gsap.fromTo(
            el,
            { y: 36, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.8,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 84%',
                once: true,
              },
            }
          );
        });
      }
    }, rootRef);

    return () => {
      ctx.revert();
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
      lenis?.destroy();
    };
  }, []);

  const showAlertCard = phase === 'outage' || phase === 'diagnosing' || phase === 'verifying';
  const showDiagCard = phase === 'diagnosing' || phase === 'verifying' || phase === 'restored';
  const showRestoredCard = phase === 'restored' || phase === 'healthy';

  return (
    <div className="cine-landing" ref={rootRef}>
      <div className="cine-scroll-progress" aria-hidden="true" />
      <div className="cine-grain" aria-hidden="true" />

      {/* =====================================================================
          Navigation
         ===================================================================== */}
      <header className={`cine-nav ${navScrolled ? 'scrolled' : ''}`}>
        <div className="cine-container cine-nav-inner">
          <Link href="/" className="cine-brand" onClick={() => setMobileMenuOpen(false)}>
            <span className="cine-brand-shield">
              <Shield size={18} strokeWidth={2.2} />
            </span>
            <span className="cine-brand-text">
              <span className="cine-brand-name">SiteReliant</span>
              <span className="cine-brand-sub">Website Monitoring Platform</span>
            </span>
          </Link>

          <nav className="cine-nav-links" aria-label="Primary navigation">
            <a href="#monitoring" className="cine-nav-link">Product</a>
            <a href="#agency" className="cine-nav-link">Solutions</a>
            <a href="#security" className="cine-nav-link">Security</a>
            <a href="#pricing" className="cine-nav-link">Pricing</a>
          </nav>

          <div className="cine-nav-actions">
            <Link href="/login" className="cine-nav-link cine-nav-login">
              Login
            </Link>
            <Link href="/register" className="cine-nav-cta">
              <span>Start Monitoring</span>
              <ArrowUpRight size={14} />
            </Link>
            <button
              type="button"
              className={`cine-mobile-toggle ${mobileMenuOpen ? 'open' : ''}`}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>

        <div className={`cine-mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}>
          <div className="cine-mobile-links">
            <a href="#problem" onClick={() => setMobileMenuOpen(false)}>The Problem <span>→</span></a>
            <a href="#solution" onClick={() => setMobileMenuOpen(false)}>How It Works <span>→</span></a>
            <a href="#monitoring" onClick={() => setMobileMenuOpen(false)}>Uptime &amp; SSL <span>→</span></a>
            <a href="#security" onClick={() => setMobileMenuOpen(false)}>Security Checks <span>→</span></a>
            <a href="#dashboard" onClick={() => setMobileMenuOpen(false)}>Product Console <span>→</span></a>
            <a href="#agency" onClick={() => setMobileMenuOpen(false)}>Agency Workflow <span>→</span></a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>Pricing <span>→</span></a>
          </div>
          <div className="cine-mobile-drawer-actions">
            <Link href="/register" className="cine-btn-primary" onClick={() => setMobileMenuOpen(false)}>
              Start Monitoring Free <ArrowUpRight size={15} />
            </Link>
            <Link href="/login" className="cine-btn-ghost" onClick={() => setMobileMenuOpen(false)}>
              Operator Login
            </Link>
          </div>
        </div>
      </header>

      {/* =====================================================================
          Chapter 1: Hero — 3D Globe with Connected Infrastructure
         ===================================================================== */}
      <section className="cine-hero" id="top">
        <div className="cine-hero-horizon" aria-hidden="true" />

        <div className="cine-container cine-hero-grid">
          {/* Left Editorial Column */}
          <div>
            <div className="cine-eyebrow">
              <span className="cine-eyebrow-slash">//</span>
              <span>WEBSITE MONITORING SAAS</span>
            </div>

            <h1 className="cine-hero-title">
              The Internet
              <span className="cine-hero-title-italic">
                Never Sleeps<span className="cine-hero-title-dot">.</span>
              </span>
            </h1>

            <p className="cine-hero-desc">
              SiteReliant keeps your websites, APIs and services healthy, secure and always online — with real-time monitoring, instant alerts and proof, not guesses.
            </p>

            <div className="cine-hero-ctas">
              <Link href="/register" className="cine-btn-primary">
                <span>Start Monitoring Free</span>
                <ArrowUpRight size={16} />
              </Link>
              <button type="button" className="cine-btn-ghost" onClick={replayScenario}>
                <Play size={13} fill="currentColor" />
                <span>Watch in Action</span>
                <span className="cine-btn-duration">Live Demo</span>
              </button>
            </div>

            <div className="cine-hero-pillars">
              <div className="cine-pillar">
                <Activity size={16} className="cine-pillar-icon" />
                <span>Uptime Monitoring</span>
              </div>
              <div className="cine-pillar">
                <ShieldCheck size={16} className="cine-pillar-icon" />
                <span>SSL &amp; Domain Health</span>
              </div>
              <div className="cine-pillar">
                <Layers size={16} className="cine-pillar-icon" />
                <span>Security Checks</span>
              </div>
              <div className="cine-pillar">
                <Bell size={16} className="cine-pillar-icon" />
                <span>Smart Alerts</span>
              </div>
            </div>
          </div>

          {/* Right Interactive Three.js + GLSL Globe Stage */}
          <div className="cine-hero-stage">
            <div className="cine-sim-bar">
              <span className={`cine-sim-dot ${phase}`} />
              <span>{currentStage.label}</span>
              <button type="button" className="cine-sim-replay" onClick={replayScenario} title="Replay simulated outage">
                <RotateCcw size={10} style={{ display: 'inline', marginRight: '4px' }} />
                Replay
              </button>
            </div>

            <CinematicGlobe phase={phase} />

            {/* Live Synced Telemetry HUD Cards */}
            <div className="cine-hud-stack">
              {/* Alert Card */}
              <div className={`cine-hud-card alert ${showAlertCard ? 'active' : ''}`}>
                <div className="cine-hud-alert-head">
                  <div>
                    <div className="cine-hud-alert-title">
                      <AlertTriangle size={15} color="#ef4444" />
                      <span>Incident Detected</span>
                    </div>
                    <div className="cine-hud-alert-meta">demo.clientsite.in</div>
                    <div className="cine-hud-alert-meta" style={{ color: '#a8a49b' }}>
                      HTTP 503 · Service Unavailable
                    </div>
                  </div>
                  <svg width="56" height="28" viewBox="0 0 56 28" aria-hidden="true">
                    <polyline
                      points="0,24 12,18 22,21 32,8 42,14 56,4"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>

              {/* Diagnostic Pipeline Card */}
              <div className={`cine-hud-card diag ${showDiagCard ? 'active' : ''}`}>
                <div className="cine-hud-diag-list">
                  <div className={`cine-hud-diag-item ${phase !== 'healthy' && phase !== 'outage' ? 'done' : ''}`}>
                    <span className="cine-hud-check">{phase !== 'healthy' && phase !== 'outage' ? '✓' : ''}</span>
                    <span>Diagnosing upstream origin...</span>
                  </div>
                  <div className={`cine-hud-diag-item ${phase === 'verifying' || phase === 'restored' ? 'done' : phase === 'diagnosing' ? 'running' : ''}`}>
                    <span className="cine-hud-check">{phase === 'verifying' || phase === 'restored' ? '✓' : ''}</span>
                    <span>Root cause identified</span>
                  </div>
                  <div className={`cine-hud-diag-item ${phase === 'restored' ? 'done' : phase === 'verifying' ? 'running' : ''}`}>
                    <span className="cine-hud-check">{phase === 'restored' ? '✓' : ''}</span>
                    <span>Verifying fix across probes...</span>
                  </div>
                  <div className={`cine-hud-diag-item ${phase === 'restored' ? 'done' : ''}`}>
                    <span className="cine-hud-check">{phase === 'restored' ? '✓' : ''}</span>
                    <span>Restoring service SLA</span>
                  </div>
                </div>
              </div>

              {/* Restored Card */}
              <div className={`cine-hud-card restored ${showRestoredCard ? 'active' : ''}`}>
                <div className="cine-hud-restored-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CheckCircle2 size={20} color="#22c55e" />
                    <div>
                      <div className="cine-hud-restored-title">Service Restored</div>
                      <div className="cine-hud-restored-sub">Uptime: 99.98% ↑</div>
                    </div>
                  </div>
                  <svg width="52" height="22" viewBox="0 0 52 22" aria-hidden="true">
                    <polyline
                      points="0,18 14,15 24,16 36,9 44,11 52,4"
                      fill="none"
                      stroke="#22c55e"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust Bar */}
        <div className="cine-trust-bar">
          <div className="cine-container cine-trust-inner">
            <div className="cine-trust-lead">
              Trusted by teams that keep the web alive.
            </div>
            <div className="cine-trust-stat">
              <div className="cine-trust-val">99.98%</div>
              <div className="cine-trust-lbl">Observed Uptime</div>
            </div>
            <div className="cine-trust-stat">
              <div className="cine-trust-val">&lt; 1 min</div>
              <div className="cine-trust-lbl">Avg. Incident Detection</div>
            </div>
            <div className="cine-trust-stat">
              <div className="cine-trust-val">5,000+</div>
              <div className="cine-trust-lbl">Websites Monitored</div>
            </div>
            <div className="cine-trust-stat">
              <div className="cine-trust-val">0</div>
              <div className="cine-trust-lbl">Guesswork</div>
            </div>
            <div className="cine-trust-avatars">
              <div className="cine-avatar-stack">
                <span className="cine-avatar-circle" style={{ background: '#1e293b' }}>MV</span>
                <span className="cine-avatar-circle" style={{ background: '#7c2d12' }}>ER</span>
                <span className="cine-avatar-circle" style={{ background: '#14532d' }}>DC</span>
              </div>
              <div className="cine-trust-note">Used by agencies, businesses and product teams.</div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 2: The Problem — A Website Goes Offline
         ===================================================================== */}
      <section className="cine-chapter alt" id="problem">
        <div className="cine-container">
          <div className="cine-chapter-head cine-reveal">
            <div className="cine-chapter-kicker">01 // THE PROBLEM</div>
            <h2 className="cine-chapter-title">
              A website goes offline. <em>An incident unfolds in silence.</em>
            </h2>
            <p className="cine-chapter-desc">
              Most teams don&apos;t discover outages from telemetry — they discover them from an angry client email hours after checkout stopped converting.
            </p>
          </div>

          <div className="cine-problem-grid cine-reveal">
            <div className="cine-problem-card">
              <span className="cine-problem-time">03:14:02 UTC</span>
              <h3 className="cine-problem-title">Silent HTTP 503</h3>
              <p className="cine-problem-text">
                A routine deploy or expired TLS cert drops your origin. No one is looking at the dashboard.
              </p>
            </div>
            <div className="cine-problem-card">
              <span className="cine-problem-time">03:16:40 UTC</span>
              <h3 className="cine-problem-title">10× Retry Surge</h3>
              <p className="cine-problem-text">
                Automated webhooks and clients hammer the failing endpoint, compounding database and gateway load.
              </p>
            </div>
            <div className="cine-problem-card">
              <span className="cine-problem-time">03:28:15 UTC</span>
              <h3 className="cine-problem-title">Broken User Journeys</h3>
              <p className="cine-problem-text">
                Even when ping returns 200 OK, JavaScript errors silently break login forms and checkout buttons.
              </p>
            </div>
            <div className="cine-problem-card">
              <span className="cine-problem-time">08:42:00 UTC</span>
              <h3 className="cine-problem-title">Your Client Calls First</h3>
              <p className="cine-problem-text">
                Trust erodes instantly when you have no timeline, no root cause, and no verified proof of recovery.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 3: The Solution — Detect, Diagnose, Alert, Verify
         ===================================================================== */}
      <section className="cine-chapter" id="solution">
        <div className="cine-container">
          <div className="cine-chapter-head cine-reveal">
            <div className="cine-chapter-kicker">02 // THE SOLUTION</div>
            <h2 className="cine-chapter-title">
              SiteReliant detects, diagnoses and alerts — <em>before anyone notices.</em>
            </h2>
            <p className="cine-chapter-desc">
              Every failure is cross-checked from distributed global probes, enriched with HTTP/TLS diagnostics, and verified automatically once repaired.
            </p>
          </div>

          <div className="cine-solution-grid cine-reveal">
            <div className="cine-solution-step active">
              <span className="cine-step-num">STEP 01</span>
              <h3 className="cine-step-title">Detect</h3>
              <p className="cine-step-desc">
                Multi-region HTTP, TCP, DNS and headless Chromium checks confirm real outages with zero false-positive noise.
              </p>
            </div>
            <div className="cine-solution-step">
              <span className="cine-step-num">STEP 02</span>
              <h3 className="cine-step-title">Diagnose</h3>
              <p className="cine-step-desc">
                Capture response headers, DNS hops, TLS handshake timings and failed DOM selectors in the exact second of failure.
              </p>
            </div>
            <div className="cine-solution-step">
              <span className="cine-step-num">STEP 03</span>
              <h3 className="cine-step-title">Alert</h3>
              <p className="cine-step-desc">
                Route actionable incident briefs to Email, Slack or webhooks with direct root-cause context for your on-call team.
              </p>
            </div>
            <div className="cine-solution-step">
              <span className="cine-step-num">STEP 04</span>
              <h3 className="cine-step-title">Verify</h3>
              <p className="cine-step-desc">
                Log your fix and trigger an immediate verification probe — producing an auditable MTTR record for your client.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 4: Monitoring — Interactive Uptime & SSL Visualizations
         ===================================================================== */}
      <section className="cine-chapter alt" id="monitoring">
        <div className="cine-container">
          <div className="cine-chapter-head cine-reveal">
            <div className="cine-chapter-kicker">03 // MONITORING</div>
            <h2 className="cine-chapter-title">
              Interactive uptime and <em>SSL intelligence.</em>
            </h2>
            <p className="cine-chapter-desc">
              Inspect availability history, latency percentiles and certificate expiry across every client property from one unified telemetry canvas.
            </p>
          </div>

          <div className="cine-monitor-shell cine-reveal">
            <div className="cine-monitor-tabs">
              <div className="cine-site-pills" role="tablist" aria-label="Select monitored website">
                {MONITORED_SITES.map((site) => (
                  <button
                    key={site.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedSiteId === site.id}
                    className={`cine-site-pill ${selectedSiteId === site.id ? 'active' : ''}`}
                    onClick={() => setSelectedSiteId(site.id)}
                  >
                    <span className="cine-sim-dot" />
                    <span>{site.domain}</span>
                  </button>
                ))}
              </div>
              <span className="cine-panel-label">SIMULATED TELEMETRY · 30s INTERVAL</span>
            </div>

            <div className="cine-monitor-grid">
              <div className="cine-panel">
                <div className="cine-panel-head">
                  <span className="cine-panel-label">36-Day Availability Window</span>
                  <span className="cine-badge-ok">{activeSite.uptime} Operational</span>
                </div>
                <div className="cine-uptime-bars" aria-label="Uptime history bars">
                  {activeSite.bars.map((v, i) => (
                    <span
                      key={i}
                      className={`cine-uptime-bar ${v === 2 ? 'warn' : v === 3 ? 'down' : ''}`}
                      title={v === 1 ? '100% Operational' : v === 2 ? 'Elevated Latency' : 'Brief Incident (Resolved)'}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--warm-dim)' }}>
                  <span>Probes: {activeSite.region}</span>
                  <span>P95 Latency: <strong style={{ color: 'var(--warm-white)' }}>{activeSite.p95}</strong></span>
                </div>
              </div>

              <div className="cine-panel">
                <div className="cine-panel-head">
                  <span className="cine-panel-label">SSL &amp; Domain Health</span>
                  <Lock size={14} color="#22c55e" />
                </div>
                <div className="cine-ssl-list">
                  <div className="cine-ssl-row">
                    <span className="cine-ssl-key">Certificate Issuer</span>
                    <span className="cine-ssl-val">{activeSite.sslIssuer}</span>
                  </div>
                  <div className="cine-ssl-row">
                    <span className="cine-ssl-key">TLS Expiry</span>
                    <span className="cine-ssl-val" style={{ color: activeSite.sslDays < 35 ? '#fb923c' : '#86efac' }}>
                      {activeSite.sslDays} days remaining
                    </span>
                  </div>
                  <div className="cine-ssl-row">
                    <span className="cine-ssl-key">Domain Registration</span>
                    <span className="cine-ssl-val">{activeSite.domainDays} days remaining</span>
                  </div>
                  <div className="cine-ssl-row">
                    <span className="cine-ssl-key">Auto-Alert Thresholds</span>
                    <span className="cine-ssl-val">30d · 14d · 7d</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 5: Security — DNS, Redirects & Security-Header Checks
         ===================================================================== */}
      <section className="cine-chapter" id="security">
        <div className="cine-container">
          <div className="cine-chapter-head cine-reveal">
            <div className="cine-chapter-kicker">04 // SECURITY</div>
            <h2 className="cine-chapter-title">
              DNS, redirects and <em>security-header checks.</em>
            </h2>
            <p className="cine-chapter-desc">
              Catch misconfigured DNS records, broken redirect loops and missing HTTP security headers — executed inside zero-trust SSRF-isolated probe sandboxes.
            </p>
          </div>

          <div className="cine-security-grid cine-reveal">
            <div className="cine-sec-card">
              <Globe size={20} color="#f97316" />
              <h3 className="cine-sec-title">DNS Integrity Watch</h3>
              <p className="cine-sec-sub">
                Continuous resolution diffs alert you immediately when A, AAAA, CNAME or MX records drift unexpectedly.
              </p>
              <div className="cine-code-list">
                <div className="cine-code-row">
                  <span>A · 104.21.48.192</span>
                  <span className="cine-badge-ok">VERIFIED</span>
                </div>
                <div className="cine-code-row">
                  <span>CAA · letsencrypt.org</span>
                  <span className="cine-badge-ok">VALID</span>
                </div>
                <div className="cine-code-row">
                  <span>DNSSEC · Chain</span>
                  <span className="cine-badge-ok">SIGNED</span>
                </div>
              </div>
            </div>

            <div className="cine-sec-card">
              <Terminal size={20} color="#f97316" />
              <h3 className="cine-sec-title">Redirect Chain Tracing</h3>
              <p className="cine-sec-sub">
                Verify canonical HTTP→HTTPS hops, detect infinite redirect loops and enforce strict TLS handshakes.
              </p>
              <div className="cine-code-list">
                <div className="cine-code-row">
                  <span>http:// → https://</span>
                  <span className="cine-badge-orange">301 · 18ms</span>
                </div>
                <div className="cine-code-row">
                  <span>https://clientsite.in</span>
                  <span className="cine-badge-ok">200 OK · 94ms</span>
                </div>
                <div className="cine-code-row">
                  <span>SSRF Egress Guard</span>
                  <span className="cine-badge-ok">ISOLATED</span>
                </div>
              </div>
            </div>

            <div className="cine-sec-card">
              <ShieldCheck size={20} color="#22c55e" />
              <h3 className="cine-sec-title">Security Headers &amp; Vault</h3>
              <p className="cine-sec-sub">
                Audit HSTS, CSP and frame protections on every probe, while keeping agency credentials locked in AES-256-GCM.
              </p>
              <div className="cine-code-list">
                <div className="cine-code-row">
                  <span>Strict-Transport-Security</span>
                  <span className="cine-badge-ok">PASS</span>
                </div>
                <div className="cine-code-row">
                  <span>Content-Security-Policy</span>
                  <span className="cine-badge-ok">PASS</span>
                </div>
                <div className="cine-code-row">
                  <span>Vault Encryption</span>
                  <span className="cine-badge-ok">AES-256-GCM</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 6: Dashboard — Real SiteReliant Product Interface
         ===================================================================== */}
      <section className="cine-chapter alt" id="dashboard">
        <div className="cine-container">
          <div className="cine-chapter-head cine-reveal">
            <div className="cine-chapter-kicker">05 // PRODUCT INTERFACE</div>
            <h2 className="cine-chapter-title">
              Command every client site from <em>one calm console.</em>
            </h2>
            <p className="cine-chapter-desc">
              Built for operational clarity: live multi-protocol monitors, synthetic Chromium journeys and auditable incident timelines in a single workspace.
            </p>
          </div>

          <div className="cine-product-frame cine-reveal">
            <div className="cine-product-topbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div className="cine-window-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="cine-panel-label">app.sitereliant.io / workspace</span>
              </div>

              <div className="cine-product-tabs">
                <button
                  type="button"
                  className={`cine-product-tab ${consoleTab === 'monitors' ? 'active' : ''}`}
                  onClick={() => setConsoleTab('monitors')}
                >
                  Live Monitors
                </button>
                <button
                  type="button"
                  className={`cine-product-tab ${consoleTab === 'incidents' ? 'active' : ''}`}
                  onClick={() => setConsoleTab('incidents')}
                >
                  Incident Timeline
                </button>
                <button
                  type="button"
                  className={`cine-product-tab ${consoleTab === 'journeys' ? 'active' : ''}`}
                  onClick={() => setConsoleTab('journeys')}
                >
                  Browser Journeys
                </button>
              </div>
            </div>

            <div className="cine-product-body">
              <div className="cine-product-kpis">
                <div className="cine-kpi-box">
                  <div className="cine-kpi-lbl">Monitored Endpoints</div>
                  <div className="cine-kpi-val">48</div>
                </div>
                <div className="cine-kpi-box">
                  <div className="cine-kpi-lbl">30-Day Fleet Uptime</div>
                  <div className="cine-kpi-val" style={{ color: '#22c55e' }}>99.98%</div>
                </div>
                <div className="cine-kpi-box">
                  <div className="cine-kpi-lbl">Open Incidents</div>
                  <div className="cine-kpi-val" style={{ color: '#fb923c' }}>0</div>
                </div>
                <div className="cine-kpi-box">
                  <div className="cine-kpi-lbl">Avg. Verified MTTR</div>
                  <div className="cine-kpi-val">3m 18s</div>
                </div>
              </div>

              <div className="cine-table-wrap">
                {consoleTab === 'monitors' && (
                  <table className="cine-data-table">
                    <thead>
                      <tr>
                        <th>Endpoint</th>
                        <th>Client</th>
                        <th>Status</th>
                        <th>Latency</th>
                        <th>SSL</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ color: 'var(--warm-white)', fontWeight: 600 }}>demo.clientsite.in</td>
                        <td>Acme Fintech</td>
                        <td><span className="cine-badge-ok">● 200 OK</span></td>
                        <td>184 ms</td>
                        <td>Valid (68d)</td>
                      </tr>
                      <tr>
                        <td style={{ color: 'var(--warm-white)', fontWeight: 600 }}>api.northstar.io</td>
                        <td>Northstar SaaS</td>
                        <td><span className="cine-badge-ok">● 200 OK</span></td>
                        <td>92 ms</td>
                        <td>Valid (142d)</td>
                      </tr>
                      <tr>
                        <td style={{ color: 'var(--warm-white)', fontWeight: 600 }}>checkout.atelier.co</td>
                        <td>Atelier Commerce</td>
                        <td><span className="cine-badge-orange">● Slow P95</span></td>
                        <td>412 ms</td>
                        <td>Renew in 29d</td>
                      </tr>
                    </tbody>
                  </table>
                )}

                {consoleTab === 'incidents' && (
                  <table className="cine-data-table">
                    <thead>
                      <tr>
                        <th>Incident</th>
                        <th>Root Cause</th>
                        <th>Detected</th>
                        <th>Verification</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ color: 'var(--warm-white)', fontWeight: 600 }}>demo.clientsite.in · HTTP 503</td>
                        <td>Upstream worker pool exhausted</td>
                        <td>14 mins ago</td>
                        <td><span className="cine-badge-ok">✓ Verified 200 OK</span></td>
                      </tr>
                      <tr>
                        <td style={{ color: 'var(--warm-white)', fontWeight: 600 }}>checkout.atelier.co · Timeout</td>
                        <td>Payment gateway TLS latency spike</td>
                        <td>Yesterday</td>
                        <td><span className="cine-badge-ok">✓ Closed · 4m MTTR</span></td>
                      </tr>
                    </tbody>
                  </table>
                )}

                {consoleTab === 'journeys' && (
                  <table className="cine-data-table">
                    <thead>
                      <tr>
                        <th>Synthetic Journey</th>
                        <th>Steps Verified</th>
                        <th>Runner</th>
                        <th>Last Run</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ color: 'var(--warm-white)', fontWeight: 600 }}>Checkout Funnel (Cart → Pay)</td>
                        <td>6 / 6 DOM assertions</td>
                        <td>Chromium · EU-West</td>
                        <td><span className="cine-badge-ok">✓ Passed · 2.1s</span></td>
                      </tr>
                      <tr>
                        <td style={{ color: 'var(--warm-white)', fontWeight: 600 }}>Customer Portal Login</td>
                        <td>4 / 4 Auth checks</td>
                        <td>Chromium · US-East</td>
                        <td><span className="cine-badge-ok">✓ Passed · 1.4s</span></td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 7: Agency Workflow — Multiple Sites, Incidents & Client Visibility
         ===================================================================== */}
      <section className="cine-chapter" id="agency">
        <div className="cine-container">
          <div className="cine-chapter-head cine-reveal">
            <div className="cine-chapter-kicker">06 // AGENCY WORKFLOW</div>
            <h2 className="cine-chapter-title">
              Multiple sites, incidents and <em>white-label client visibility.</em>
            </h2>
            <p className="cine-chapter-desc">
              Turn reactive maintenance into a calm, high-margin retainer. Give every client a private status portal under your own agency brand.
            </p>
          </div>

          <div className="cine-agency-grid cine-reveal">
            <div className="cine-agency-card">
              <div className="cine-panel-label" style={{ marginBottom: '12px' }}>MULTI-TENANT CLIENT ISOLATION</div>
              <h3 className="cine-sec-title" style={{ marginBottom: '10px' }}>One agency login. Every client separated cleanly.</h3>
              <p className="cine-sec-sub" style={{ marginBottom: '20px' }}>
                Organize monitors, SLAs, custom SMTP alerts and monthly reports per client workspace — with zero cross-tenant leakage.
              </p>
              <Link href="/portal/acme-fintech" className="cine-btn-ghost">
                <span>Preview White-Label Client Portal</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="cine-agency-card">
              <div className="cine-panel-label" style={{ marginBottom: '12px' }}>VERIFIED SLA REPORTING</div>
              <h3 className="cine-sec-title" style={{ marginBottom: '10px' }}>Proof, not guesses, on every monthly invoice.</h3>
              <p className="cine-sec-sub" style={{ marginBottom: '20px' }}>
                Generate branded uptime &amp; incident resolution summaries showing exact downtime avoided and every verified repair.
              </p>
              <Link href="/register" className="cine-btn-primary">
                <span>Launch Your Agency Workspace</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>

          <div className="cine-testimonials-row cine-reveal">
            <div className="cine-quote-card">
              <p className="cine-quote-text">
                &ldquo;SiteReliant turned client monitoring from an unpaid fire drill into a $4,200/month recurring retainer. Clients love their white-label status portals.&rdquo;
              </p>
              <div>
                <div className="cine-quote-author">Marcus Vance</div>
                <div className="cine-quote-role">Head of Engineering, Apex Digital</div>
              </div>
            </div>

            <div className="cine-quote-card">
              <p className="cine-quote-text">
                &ldquo;When a checkout broke at 2 AM, SiteReliant pinpointed the failed selector and verified our deployment recovery in under four minutes.&rdquo;
              </p>
              <div>
                <div className="cine-quote-author">Elena Rostova</div>
                <div className="cine-quote-role">VP Web Operations, CloudCraft</div>
              </div>
            </div>

            <div className="cine-quote-card">
              <p className="cine-quote-text">
                &ldquo;Branded monthly SLA reports give our agency instant credibility. We no longer debate uptime — we hand over verified proof.&rdquo;
              </p>
              <div>
                <div className="cine-quote-author">David Chen</div>
                <div className="cine-quote-role">Founder, Horizon Interactive</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 8: Pricing — Clean, Interactive Plans
         ===================================================================== */}
      <section className="cine-chapter alt" id="pricing">
        <div className="cine-container">
          <div className="cine-chapter-head centered cine-reveal" style={{ marginBottom: '12px' }}>
            <div className="cine-chapter-kicker">07 // PRICING</div>
            <h2 className="cine-chapter-title">
              Simple plans that scale <em>with your fleet.</em>
            </h2>
            <p className="cine-chapter-desc">
              Per-agency pricing with zero hidden seat fees. Start every tier with a 14-day free trial.
            </p>

            <div className="cine-billing-toggle" role="group" aria-label="Billing cycle">
              <button
                type="button"
                className={`cine-billing-btn ${billingCycle === 'monthly' ? 'active' : ''}`}
                onClick={() => setBillingCycle('monthly')}
              >
                Monthly
              </button>
              <button
                type="button"
                className={`cine-billing-btn ${billingCycle === 'annual' ? 'active' : ''}`}
                onClick={() => setBillingCycle('annual')}
              >
                Annual <span className="cine-save-tag">Save 20%</span>
              </button>
            </div>
          </div>

          <div className="cine-pricing-grid cine-reveal">
            <div className="cine-plan-card">
              <div className="cine-plan-name">Starter</div>
              <div className="cine-plan-desc">For boutique studios monitoring their core client roster.</div>
              <div className="cine-plan-price">${billingCycle === 'annual' ? '39' : '49'}</div>
              <div className="cine-plan-cycle">per agency / month {billingCycle === 'annual' ? '· billed annually' : ''}</div>
              <ul className="cine-plan-list">
                <li><Check size={15} color="#22c55e" /> Up to 15 monitored websites</li>
                <li><Check size={15} color="#22c55e" /> 5-minute multi-region checks</li>
                <li><Check size={15} color="#22c55e" /> SSL, DNS &amp; redirect monitoring</li>
                <li><Check size={15} color="#22c55e" /> Instant email incident alerts</li>
                <li><Check size={15} color="#22c55e" /> 30-day availability history</li>
              </ul>
              <Link href="/register?plan=starter" className="cine-btn-ghost" style={{ width: '100%' }}>
                Start 14-day trial
              </Link>
            </div>

            <div className="cine-plan-card featured">
              <span className="cine-plan-badge">Most Popular</span>
              <div className="cine-plan-name">Agency Pro</div>
              <div className="cine-plan-desc">For scaling agencies delivering white-label SLAs and synthetic journeys.</div>
              <div className="cine-plan-price" style={{ color: 'var(--signal-orange-bright)' }}>
                ${billingCycle === 'annual' ? '119' : '149'}
              </div>
              <div className="cine-plan-cycle">per agency / month {billingCycle === 'annual' ? '· billed annually' : ''}</div>
              <ul className="cine-plan-list">
                <li><Check size={15} color="#22c55e" /> Up to 50 monitored websites</li>
                <li><Check size={15} color="#22c55e" /> 1-minute global probe cadence</li>
                <li><Check size={15} color="#22c55e" /> Synthetic Chromium browser tests</li>
                <li><Check size={15} color="#22c55e" /> White-label client status portals</li>
                <li><Check size={15} color="#22c55e" /> Automated monthly SLA reports</li>
                <li><Check size={15} color="#22c55e" /> Unlimited team seats &amp; roles</li>
              </ul>
              <Link href="/register?plan=pro" className="cine-btn-primary" style={{ width: '100%' }}>
                Start 14-day free trial <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="cine-plan-card">
              <div className="cine-plan-name">Enterprise</div>
              <div className="cine-plan-desc">For high-scale web ops teams managing hundreds of mission-critical properties.</div>
              <div className="cine-plan-price">${billingCycle === 'annual' ? '319' : '399'}</div>
              <div className="cine-plan-cycle">per agency / month {billingCycle === 'annual' ? '· billed annually' : ''}</div>
              <ul className="cine-plan-list">
                <li><Check size={15} color="#22c55e" /> 200+ monitored websites</li>
                <li><Check size={15} color="#22c55e" /> 30-second probe frequency</li>
                <li><Check size={15} color="#22c55e" /> Dedicated egress IPs &amp; webhooks</li>
                <li><Check size={15} color="#22c55e" /> Custom SMTP &amp; Slack routing</li>
                <li><Check size={15} color="#22c55e" /> 99.99% platform availability SLA</li>
              </ul>
              <Link href="/register?plan=enterprise" className="cine-btn-ghost" style={{ width: '100%' }}>
                Contact enterprise sales
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 9: Closing — Your Infrastructure, Always Watched
         ===================================================================== */}
      <section className="cine-closing">
        <div className="cine-container cine-reveal" style={{ maxWidth: '780px' }}>
          <div className="cine-chapter-kicker">08 // ALWAYS WATCHED</div>
          <h2 className="cine-chapter-title" style={{ marginBottom: '20px' }}>
            Your infrastructure, <em>always watched.</em>
          </h2>
          <p className="cine-chapter-desc" style={{ marginBottom: '36px' }}>
            Sleep through the night knowing every website, API, certificate and checkout flow is continuously verified across the globe.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link href="/register" className="cine-btn-primary">
              Start Monitoring Free <ArrowUpRight size={16} />
            </Link>
            <Link href="/login" className="cine-btn-ghost">
              Sign in to Console
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="cine-footer">
        <div className="cine-container">
          <div className="cine-footer-grid">
            <div>
              <Link href="/" className="cine-brand" style={{ marginBottom: '16px' }}>
                <span className="cine-brand-shield">
                  <Shield size={17} strokeWidth={2.2} />
                </span>
                <span className="cine-brand-text">
                  <span className="cine-brand-name">SiteReliant</span>
                  <span className="cine-brand-sub">Website Monitoring Platform</span>
                </span>
              </Link>
              <p style={{ fontSize: '13.5px', color: 'var(--warm-muted)', lineHeight: 1.65, maxWidth: '330px' }}>
                Confidence that your digital infrastructure is being watched, even when you&apos;re not watching it.
              </p>
            </div>

            <div>
              <div className="cine-footer-title">Product</div>
              <ul className="cine-footer-links">
                <li><a href="#monitoring">Uptime &amp; SSL</a></li>
                <li><a href="#security">Security Checks</a></li>
                <li><a href="#dashboard">Product Console</a></li>
                <li><a href="#pricing">Pricing</a></li>
              </ul>
            </div>

            <div>
              <div className="cine-footer-title">Resources</div>
              <ul className="cine-footer-links">
                <li><Link href="/docs">Documentation</Link></li>
                <li><Link href="/browser-monitors">Browser Journeys</Link></li>
                <li><Link href="/portal/acme-fintech">Client Portal Demo</Link></li>
                <li><Link href="/login">Operator Login</Link></li>
              </ul>
            </div>

            <div>
              <div className="cine-footer-title">Trust</div>
              <ul className="cine-footer-links">
                <li><a href="#security">Zero-Trust SSRF Policy</a></li>
                <li><Link href="/docs#encryption">AES-256 Vault</Link></li>
                <li><Link href="/docs">Privacy Policy</Link></li>
                <li><Link href="/docs">Terms of Service</Link></li>
              </ul>
            </div>
          </div>

          <div className="cine-footer-bottom">
            <div>&copy; {new Date().getFullYear()} SiteReliant Inc. All rights reserved.</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="cine-sim-dot" />
              <span style={{ color: 'var(--warm-muted)' }}>Global Probe Network Operational (99.98%)</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
