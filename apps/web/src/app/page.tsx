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
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { IncidentPhase } from '../components/landing/CinematicGlobe';
import {
  AgencyPortalMorph,
  SecurityProtocolTheater,
  TelemetryInstrument,
} from '../components/landing/CinematicInstruments';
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

const AUTOPSY_BEATS = [
  {
    time: '03:14',
    sec: '02',
    code: 'HTTP 503 · ORIGIN DOWN',
    title: 'An origin silently drops.',
    body: 'A routine dependency bump or unrenewed TLS certificate takes down your client’s primary endpoint. No alert fires because nobody is staring at a dashboard at 3 AM.',
    ecg: 'M0,24 L48,24 L60,6 L72,40 L84,24 L132,24 L144,14 L156,30 L168,24 L320,24',
  },
  {
    time: '03:16',
    sec: '40',
    code: '10× RETRY STORM',
    title: 'Retry traffic floods the gateway.',
    body: 'Webhooks, mobile apps and impatient visitors hammer the failing route. Connection pools saturate, turning a minor hiccup into a cascading database stall.',
    ecg: 'M0,24 L40,24 L52,18 L64,28 L76,24 L110,24 L120,22 L130,26 L140,24 L320,24',
  },
  {
    time: '03:28',
    sec: '15',
    code: 'CHECKOUT SILENT FAILURE',
    title: 'Ping says 200 OK. Revenue is $0.',
    body: 'Basic uptime checkers never notice a broken Stripe script or failed auth submit. Real customers hit a dead button while legacy monitors report all green.',
    ecg: 'M0,24 L90,24 L98,21 L106,26 L114,24 L320,24',
  },
  {
    time: '08:42',
    sec: '00',
    code: '5H 28M UNDETECTED',
    title: 'Your client calls you first.',
    body: 'The most expensive sentence in agency life: “Hey, is our website down?” Without a timeline, root cause or verified recovery proof, client trust evaporates.',
    ecg: 'M0,24 L320,24',
  },
];

const REFLEX_STAGES = [
  {
    num: '01',
    title: 'Detect',
    desc: 'Multi-region HTTP, TCP, DNS and headless Chromium runners confirm real outages in under 60 seconds with zero false-alarm noise.',
    payload: 'PROBE [BOM, FRA, IAD] → HTTP/2 503 confirmed by 3/3 nodes · quorum=100%',
    badge: '420ms QUORUM',
  },
  {
    num: '02',
    title: 'Diagnose',
    desc: 'Capture exact response headers, DNS hops, TLS handshake timings and failed DOM selectors in the exact millisecond of failure.',
    payload: 'ROOT_CAUSE: upstream_worker_pool_exhausted · TLS 1.3 OK (29ms) · DNS OK (11ms)',
    badge: 'AUTO-TRIAGED',
  },
  {
    num: '03',
    title: 'Alert',
    desc: 'Dispatch calm, actionable incident dossiers to Email, Slack or webhooks with direct remediation context for on-call engineers.',
    payload: 'DISPATCH → #ops-oncall + agency@apexdigital.co · SLA countdown armed (15m)',
    badge: 'SENT IN 1.2s',
  },
  {
    num: '04',
    title: 'Verify',
    desc: 'Log your deployment fix and trigger an immediate global confirmation probe — signing cryptographic MTTR proof for your client.',
    payload: 'VERIFY → HTTP/2 200 OK (84ms) across 3 regions · SHA-256 SLA receipt signed',
    badge: 'VERIFIED PROOF',
  },
];

const CONSOLE_ROWS = {
  monitors: [
    {
      name: 'demo.clientsite.in',
      client: 'Acme Fintech',
      status: '200 OK',
      tone: 'ok',
      metric: '184 ms',
      detail: 'BOM · FRA · IAD · TLS 1.3 valid (68d remaining) · Last check 9s ago',
    },
    {
      name: 'api.northstar.io',
      client: 'Northstar SaaS',
      status: '200 OK',
      tone: 'ok',
      metric: '92 ms',
      detail: 'FRA · SIN · NRT · GraphQL health assertion passed · Last check 14s ago',
    },
    {
      name: 'checkout.atelier.co',
      client: 'Atelier Commerce',
      status: 'SLOW P95',
      tone: 'warn',
      metric: '412 ms',
      detail: 'JFK · LHR · SYD · Payment gateway TLS spike detected · Cert expires in 29d',
    },
  ],
  incidents: [
    {
      name: 'demo.clientsite.in · HTTP 503',
      client: 'Acme Fintech',
      status: 'VERIFIED FIX',
      tone: 'ok',
      metric: '3m 12s MTTR',
      detail: 'Root cause: Upstream worker pool exhausted · Confirmed 200 OK across 3 regions',
    },
    {
      name: 'checkout.atelier.co · Timeout',
      client: 'Atelier Commerce',
      status: 'CLOSED',
      tone: 'ok',
      metric: '4m 05s MTTR',
      detail: 'Root cause: Gateway TLS handshake stall · Client SLA report auto-updated',
    },
  ],
  journeys: [
    {
      name: 'Checkout Funnel (Cart → Pay)',
      client: 'Atelier Commerce',
      status: '6/6 PASSED',
      tone: 'ok',
      metric: '2.1s run',
      detail: 'Headless Chromium (EU-West) · DOM assertions + visual diff passed',
    },
    {
      name: 'Customer Portal Login Flow',
      client: 'Acme Fintech',
      status: '4/4 PASSED',
      tone: 'ok',
      metric: '1.4s run',
      detail: 'Headless Chromium (US-East) · Auth token + dashboard render verified',
    },
  ],
};

export default function LandingPage() {
  const [navScrolled, setNavScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(1);
  const [activeBeat, setActiveBeat] = useState(0);
  const [activeReflex, setActiveReflex] = useState(0);
  const [consoleTab, setConsoleTab] = useState<'monitors' | 'incidents' | 'journeys'>('monitors');
  const [selectedRowIdx, setSelectedRowIdx] = useState(0);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  const rootRef = useRef<HTMLDivElement>(null);

  const currentStage = INCIDENT_SEQUENCE[phaseIdx];
  const phase = currentStage.phase;
  const activeConsoleRows = CONSOLE_ROWS[consoleTab];
  const inspectedRow = activeConsoleRows[selectedRowIdx] ?? activeConsoleRows[0];

  // Live simulated hero globe lifecycle
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPhaseIdx((prev) => (prev + 1) % INCIDENT_SEQUENCE.length);
    }, currentStage.durationMs);
    return () => window.clearTimeout(timer);
  }, [phaseIdx, currentStage.durationMs]);

  // Continuous auto-sweep on Chapter 3 Reflex rail
  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveReflex((prev) => (prev + 1) % REFLEX_STAGES.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  const replayScenario = () => setPhaseIdx(1);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Lenis + GSAP ScrollTrigger Choreography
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

    const onScroll = () => setNavScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const ctx = gsap.context(() => {
      // Hairline top scroll progress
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
        // 1. Hero Kinetic Word-by-Word Masked Rise
        gsap.fromTo(
          '.aw-word-inner',
          { yPercent: 115, rotate: 2.5, opacity: 0 },
          {
            yPercent: 0,
            rotate: 0,
            opacity: 1,
            duration: 1.05,
            stagger: 0.09,
            ease: 'power4.out',
            delay: 0.1,
          }
        );

        gsap.fromTo(
          ['.cine-eyebrow', '.cine-hero-desc', '.cine-hero-ctas', '.cine-hero-pillars'],
          { y: 28, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.85, stagger: 0.1, ease: 'power3.out', delay: 0.25 }
        );

        // 2. Hero Scroll-Scrubbed Parallax (full-bleed globe & typography depth)
        gsap.to('.cine-globe-fullbleed', {
          y: -70,
          scale: 1.06,
          ease: 'none',
          scrollTrigger: {
            trigger: '.cine-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.8,
          },
        });

        gsap.to('.cine-hero-grid', {
          y: -45,
          opacity: 0.4,
          ease: 'none',
          scrollTrigger: {
            trigger: '.cine-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });

        // 3. Chapter Display Headlines — Masked Clip-Path Reveal on Scroll
        gsap.utils.toArray<HTMLElement>('.aw-display, .aw-finale-title').forEach((titleEl) => {
          gsap.fromTo(
            titleEl,
            { clipPath: 'inset(0% 0% 100% 0%)', y: 44, opacity: 0.15 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              y: 0,
              opacity: 1,
              duration: 0.95,
              ease: 'power4.out',
              scrollTrigger: {
                trigger: titleEl,
                start: 'top 86%',
                once: true,
              },
            }
          );
        });

        // 4. Kickers & Editorial Lead Paragraphs — Directional Slide
        gsap.utils.toArray<HTMLElement>('.aw-kicker, .aw-lead').forEach((el) => {
          gsap.fromTo(
            el,
            { x: -24, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.8,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                once: true,
              },
            }
          );
        });

        // 5. Chapter 2: Sync sticky outage clock with scroll beats
        gsap.utils.toArray<HTMLElement>('.aw-beat').forEach((beatEl, idx) => {
          ScrollTrigger.create({
            trigger: beatEl,
            start: 'top 58%',
            end: 'bottom 42%',
            onEnter: () => setActiveBeat(idx),
            onEnterBack: () => setActiveBeat(idx),
          });
        });

        // 6. Chapter 6: 3D Command Deck scroll-unfold (desktop)
        const mm = gsap.matchMedia();
        mm.add('(min-width: 900px)', () => {
          gsap.fromTo(
            '.aw-deck-frame',
            { rotateX: 14, scale: 0.94, y: 36 },
            {
              rotateX: 0,
              scale: 1,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: '.aw-deck-stage',
                start: 'top 84%',
                end: 'top 26%',
                scrub: 0.7,
              },
            }
          );
        });

        // 7. Editorial instrument & block reveals
        gsap.utils.toArray<HTMLElement>('.aw-reveal').forEach((el) => {
          gsap.fromTo(
            el,
            { y: 34, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.8,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 86%',
                once: true,
              },
            }
          );
        });

        // Refresh ScrollTrigger measurements after web fonts finish loading
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => ScrollTrigger.refresh());
        }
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

  const currentBeat = AUTOPSY_BEATS[activeBeat] ?? AUTOPSY_BEATS[0];
  const currentReflex = REFLEX_STAGES[activeReflex] ?? REFLEX_STAGES[0];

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
            <img
              src="/branding/logo-icon.png"
              alt="SiteReliant"
              style={{ height: '34px', width: '34px', display: 'block', objectFit: 'contain' }}
            />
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
            <a href="#solution" onClick={() => setMobileMenuOpen(false)}>The Reflex <span>→</span></a>
            <a href="#monitoring" onClick={() => setMobileMenuOpen(false)}>Uptime &amp; SSL <span>→</span></a>
            <a href="#security" onClick={() => setMobileMenuOpen(false)}>Security Audit <span>→</span></a>
            <a href="#dashboard" onClick={() => setMobileMenuOpen(false)}>Command Deck <span>→</span></a>
            <a href="#agency" onClick={() => setMobileMenuOpen(false)}>Agency Portals <span>→</span></a>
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
        {/* Full-Bleed 100vw x 100vh Interactive Three.js + GLSL Globe */}
        <CinematicGlobe phase={phase} />

        {/* Bottom-left Kinetic Scroll Indicator */}
        <a href="#problem" className="aw-scroll-cue" aria-label="Scroll to explore">
          <span className="aw-scroll-mouse">
            <span className="aw-scroll-wheel" />
          </span>
          <span>Scroll</span>
        </a>

        <div className="cine-container cine-hero-grid">
          <div>
            <div className="cine-eyebrow">
              <span className="cine-eyebrow-slash">//</span>
              <span>WEBSITE MONITORING SAAS</span>
            </div>

            <h1 className="cine-hero-title">
              <span className="aw-word-mask">
                <span className="aw-word-inner">The</span>
              </span>{' '}
              <span className="aw-word-mask">
                <span className="aw-word-inner">Internet</span>
              </span>
              <span className="cine-hero-title-italic">
                <span className="aw-word-mask">
                  <span className="aw-word-inner aw-shimmer-orange">Never</span>
                </span>{' '}
                <span className="aw-word-mask">
                  <span className="aw-word-inner aw-shimmer-orange">Sleeps</span>
                </span>
                <span className="aw-word-mask">
                  <span className="aw-word-inner cine-hero-title-dot">.</span>
                </span>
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

          <div className="cine-hero-stage">
            <div className="cine-sim-bar">
              <span className={`cine-sim-dot ${phase}`} />
              <span>{currentStage.label}</span>
              <button type="button" className="cine-sim-replay" onClick={replayScenario} title="Replay simulated outage">
                <RotateCcw size={10} style={{ display: 'inline', marginRight: '4px' }} />
                Replay
              </button>
            </div>

            <div className="cine-hud-stack">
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
                    <polyline points="0,24 12,18 22,21 32,8 42,14 56,4" fill="none" stroke="#ef4444" strokeWidth="2" />
                  </svg>
                </div>
              </div>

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
                    <polyline points="0,18 14,15 24,16 36,9 44,11 52,4" fill="none" stroke="#22c55e" strokeWidth="2" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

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

      {/* Infinite Live Global Probe Telemetry Marquee */}
      <div className="aw-ticker-wrap" aria-label="Live global probe telemetry">
        <div className="aw-ticker-track">
          {[0, 1].map((dup) => (
            <React.Fragment key={dup}>
              <span className="aw-ticker-item"><span className="aw-ticker-dot" /> <strong>BOM · MUMBAI</strong> 23ms</span>
              <span className="aw-ticker-item"><span className="aw-ticker-dot" /> <strong>FRA · FRANKFURT</strong> 18ms</span>
              <span className="aw-ticker-item"><span className="aw-ticker-dot" /> <strong>IAD · VIRGINIA</strong> 14ms</span>
              <span className="aw-ticker-item"><span className="aw-ticker-dot" /> <strong>SIN · SINGAPORE</strong> 41ms</span>
              <span className="aw-ticker-item"><span className="aw-ticker-dot orange" /> <strong>TLS 1.3</strong> AUTO-VERIFIED</span>
              <span className="aw-ticker-item"><span className="aw-ticker-dot" /> <strong>NRT · TOKYO</strong> 52ms</span>
              <span className="aw-ticker-item"><span className="aw-ticker-dot" /> <strong>SYD · SYDNEY</strong> 58ms</span>
              <span className="aw-ticker-item"><span className="aw-ticker-dot orange" /> <strong>SSRF SANDBOX</strong> ZERO-TRUST EGRESS</span>
              <span className="aw-ticker-item"><span className="aw-ticker-dot" /> <strong>LHR · LONDON</strong> 16ms</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* =====================================================================
          Chapter 2: The Problem — Sticky Documentary Outage Autopsy
         ===================================================================== */}
      <section className="aw-section crimson-wash" id="problem">
        <div className="cine-container">
          <div className="aw-autopsy-grid">
            {/* Sticky Left Documentary Clock & Flatlining ECG */}
            <div className="aw-autopsy-sticky">
              <div className="aw-kicker">01 · OUTAGE AUTOPSY</div>
              <h2 className="aw-display">
                An outage unfolds <em>in silence.</em>
              </h2>
              <p className="aw-lead" style={{ marginTop: '18px' }}>
                Without continuous multi-region verification, failures compound for hours while your team sleeps — until a client sends the screenshot.
              </p>

              <div className="aw-clock-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="aw-micro-lbl">INCIDENT TIMECODE (UTC)</span>
                  <span className="aw-mono-tag" style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.35)' }}>
                    {currentBeat.code}
                  </span>
                </div>
                <div className="aw-clock-readout">
                  {currentBeat.time}:<span>{currentBeat.sec}</span>
                </div>
                <div className="aw-micro-lbl" style={{ color: 'var(--warm-muted)' }}>
                  SCROLL OR CLICK BEATS TO INSPECT CASCADE
                </div>

                <div className="aw-ecg-wrap">
                  <svg viewBox="0 0 320 48" width="100%" height="48" preserveAspectRatio="none">
                    <path
                      d={currentBeat.ecg}
                      fill="none"
                      stroke="rgba(239, 68, 68, 0.25)"
                      strokeWidth="1.5"
                    />
                    <path
                      className="aw-ecg-live"
                      d={currentBeat.ecg}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ transition: 'd 0.45s ease' }}
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Right Editorial Beats */}
            <div className="aw-autopsy-beats">
              {AUTOPSY_BEATS.map((beat, idx) => (
                <article
                  key={beat.time}
                  className={`aw-beat ${activeBeat === idx ? 'active' : ''}`}
                  onClick={() => setActiveBeat(idx)}
                  onMouseEnter={() => setActiveBeat(idx)}
                >
                  <div className="aw-beat-meta">
                    <span>{beat.time}:{beat.sec} UTC</span>
                    <span>//</span>
                    <span>{beat.code}</span>
                  </div>
                  <h3 className="aw-beat-title">{beat.title}</h3>
                  <p className="aw-beat-body">{beat.body}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 3: The Solution — Architectural 4-Stage Signal Rail
         ===================================================================== */}
      <section className="aw-section obsidian-deep" id="solution">
        <div className="cine-container">
          <div className="aw-header-split aw-reveal">
            <div>
              <div className="aw-kicker">02 · THE REFLEX</div>
              <h2 className="aw-display">
                Detect, diagnose and verify — <em>in seconds.</em>
              </h2>
            </div>
            <p className="aw-lead">
              SiteReliant isn&apos;t another noisy ping list. It is a deterministic four-stage response engine that turns chaos into verified proof.
            </p>
          </div>

          <div className="aw-rail-wrap aw-reveal">
            <div className="aw-rail-track" aria-hidden="true">
              <div
                className="aw-rail-beam"
                style={{ width: `${((activeReflex + 1) / REFLEX_STAGES.length) * 100}%` }}
              />
            </div>

            <div className="aw-reflex-grid">
              {REFLEX_STAGES.map((stage, idx) => (
                <button
                  key={stage.num}
                  type="button"
                  className={`aw-reflex-node ${activeReflex === idx ? 'active' : ''}`}
                  onMouseEnter={() => setActiveReflex(idx)}
                  onClick={() => setActiveReflex(idx)}
                >
                  <div className="aw-reflex-num">{stage.num}</div>
                  <div className="aw-reflex-title">{stage.title}</div>
                  <p className="aw-reflex-desc">{stage.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Live Telemetry Payload Bar synced to active stage */}
          <div className="aw-reflex-terminal aw-reveal">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--warm-white)' }}>
              <Terminal size={15} color="#f97316" />
              <span>{currentReflex.payload}</span>
            </div>
            <span className="aw-mono-tag accent">{currentReflex.badge}</span>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 4: Monitoring — Luxury Oscilloscope & SSL Instrument
         ===================================================================== */}
      <section className="aw-section emerald-wash" id="monitoring">
        <div className="cine-container">
          <div className="aw-header-split aw-reveal">
            <div>
              <div className="aw-kicker">03 · TELEMETRY INSTRUMENT</div>
              <h2 className="aw-display">
                Uptime &amp; SSL, <em>rendered with precision.</em>
              </h2>
            </div>
            <p className="aw-lead">
              Switch endpoints to inspect real-time latency waveforms, 48-day LED availability matrices, and orbital TLS certificate lifespans.
            </p>
          </div>

          <div className="aw-reveal">
            <TelemetryInstrument />
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 5: Security — Interactive Protocol Audit Theater
         ===================================================================== */}
      <section className="aw-section obsidian-deep" id="security">
        <div className="cine-container">
          <div className="aw-header-split aw-reveal">
            <div>
              <div className="aw-kicker">04 · ZERO-TRUST SECURITY</div>
              <h2 className="aw-display">
                DNS, redirects and <em>hardened headers.</em>
              </h2>
            </div>
            <p className="aw-lead">
              Every probe executes inside an SSRF-isolated egress sandbox while auditing DNSSEC, canonical HTTPS hops and strict transport policies.
            </p>
          </div>

          <div className="aw-reveal">
            <SecurityProtocolTheater />
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 6: Dashboard — 3D Scroll-Unfolding Command Deck
         ===================================================================== */}
      <section className="aw-section" id="dashboard">
        <div className="cine-container">
          <div className="aw-header-split aw-reveal">
            <div>
              <div className="aw-kicker">05 · THE COMMAND DECK</div>
              <h2 className="aw-display">
                One calm console for <em>every client site.</em>
              </h2>
            </div>
            <p className="aw-lead">
              Click any tab or row below to inspect live multi-region endpoints, verified incident MTTRs, and headless Chromium browser journeys.
            </p>
          </div>

          <div className="aw-deck-stage">
            <div className="aw-deck-frame">
              <div className="cine-product-topbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div className="cine-window-dots"><span /><span /><span /></div>
                  <span className="cine-panel-label">app.sitereliant.io / agency-ops</span>
                </div>
                <span className="aw-mono-tag" style={{ color: '#86efac' }}>● 48 MONITORS STREAMING</span>
              </div>

              <div className="aw-deck-shell">
                <aside className="aw-deck-sidebar">
                  <button
                    type="button"
                    className={`aw-deck-nav-btn ${consoleTab === 'monitors' ? 'active' : ''}`}
                    onClick={() => { setConsoleTab('monitors'); setSelectedRowIdx(0); }}
                  >
                    <span>Live Monitors</span>
                    <span className="aw-micro-lbl">48</span>
                  </button>
                  <button
                    type="button"
                    className={`aw-deck-nav-btn ${consoleTab === 'incidents' ? 'active' : ''}`}
                    onClick={() => { setConsoleTab('incidents'); setSelectedRowIdx(0); }}
                  >
                    <span>Incidents</span>
                    <span className="aw-micro-lbl">2</span>
                  </button>
                  <button
                    type="button"
                    className={`aw-deck-nav-btn ${consoleTab === 'journeys' ? 'active' : ''}`}
                    onClick={() => { setConsoleTab('journeys'); setSelectedRowIdx(0); }}
                  >
                    <span>Browser Journeys</span>
                    <span className="aw-micro-lbl">12</span>
                  </button>
                </aside>

                <div className="aw-deck-main">
                  <div className="cine-table-wrap">
                    <table className="cine-data-table">
                      <thead>
                        <tr>
                          <th>Target</th>
                          <th>Client Workspace</th>
                          <th>State</th>
                          <th>Telemetry</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeConsoleRows.map((row, idx) => (
                          <tr
                            key={row.name}
                            className="aw-deck-row-btn"
                            onClick={() => setSelectedRowIdx(idx)}
                            style={selectedRowIdx === idx ? { background: 'rgba(249,115,22,0.08)' } : undefined}
                          >
                            <td style={{ color: 'var(--warm-white)', fontWeight: 600 }}>{row.name}</td>
                            <td>{row.client}</td>
                            <td>
                              <span className={row.tone === 'ok' ? 'cine-badge-ok' : 'cine-badge-orange'}>
                                ● {row.status}
                              </span>
                            </td>
                            <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{row.metric}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Interactive Inspector Strip */}
                  <div className="aw-inspector-strip">
                    <div>
                      <div className="aw-micro-lbl" style={{ color: 'var(--signal-orange-bright)', marginBottom: '4px' }}>
                        INSPECTING · {inspectedRow.name}
                      </div>
                      <div style={{ color: 'var(--warm-white)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                        {inspectedRow.detail}
                      </div>
                    </div>
                    <Link href="/register" className="cine-nav-cta">
                      Open Full Console <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 7: Agency Workflow — Morphing White-Label Portal + Pull Quotes
         ===================================================================== */}
      <section className="aw-section obsidian-deep" id="agency">
        <div className="cine-container">
          <div className="aw-header-split aw-reveal">
            <div>
              <div className="aw-kicker">06 · AGENCY WORKFLOW</div>
              <h2 className="aw-display">
                Your brand on the portal. <em>Our engine underneath.</em>
              </h2>
            </div>
            <p className="aw-lead">
              Switch agency profiles below to see how white-label status pages and verified monthly SLA reports turn maintenance into recurring revenue.
            </p>
          </div>

          <div className="aw-reveal">
            <AgencyPortalMorph />
          </div>

          {/* Editorial Pull-Quote Strip */}
          <div className="aw-editorial-quotes aw-reveal">
            <blockquote className="aw-pull-quote">
              <p className="aw-pull-text">
                &ldquo;Turned client monitoring from an unpaid fire drill into a $4,200/month recurring retainer.&rdquo;
              </p>
              <div>
                <div className="cine-quote-author">Marcus Vance</div>
                <div className="cine-quote-role">Head of Engineering, Apex Digital</div>
              </div>
            </blockquote>

            <blockquote className="aw-pull-quote">
              <p className="aw-pull-text">
                &ldquo;Pinpointed a 2 AM Black Friday checkout failure and verified our fix in under four minutes.&rdquo;
              </p>
              <div>
                <div className="cine-quote-author">Elena Rostova</div>
                <div className="cine-quote-role">VP Web Operations, CloudCraft</div>
              </div>
            </blockquote>

            <blockquote className="aw-pull-quote">
              <p className="aw-pull-text">
                &ldquo;We never argue about uptime anymore — we hand over cryptographically verified SLA proof.&rdquo;
              </p>
              <div>
                <div className="cine-quote-author">David Chen</div>
                <div className="cine-quote-role">Founder, Horizon Interactive</div>
              </div>
            </blockquote>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Chapter 8: Pricing — Architectural Ledger
         ===================================================================== */}
      <section className="aw-section" id="pricing">
        <div className="cine-container">
          <div className="aw-header-split aw-reveal" style={{ marginBottom: '36px' }}>
            <div>
              <div className="aw-kicker">07 · PRICING</div>
              <h2 className="aw-display">
                Transparent tiers <em>built for fleets.</em>
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '16px' }}>
              <p className="aw-lead">
                Simple per-agency pricing with zero hidden seat fees. Every tier includes a 14-day free trial.
              </p>
              <div className="cine-billing-toggle" style={{ margin: 0 }} role="group" aria-label="Billing cycle">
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
          </div>

          <div className="aw-pricing-ledger aw-reveal">
            <div className="aw-tier">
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

            <div className="aw-tier pro">
              <span className="aw-mono-tag accent" style={{ alignSelf: 'flex-start', marginBottom: '12px' }}>
                MOST POPULAR
              </span>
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

            <div className="aw-tier">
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
          Chapter 9: Solar-Eclipse Closing Finale
         ===================================================================== */}
      <section className="aw-finale">
        <div className="aw-eclipse-arc" aria-hidden="true" />
        <div className="cine-container aw-reveal" style={{ position: 'relative', zIndex: 2, maxWidth: '880px' }}>
          <div className="aw-kicker" style={{ justifyContent: 'center' }}>08 · ALWAYS WATCHED</div>
          <h2 className="aw-finale-title">
            Your infrastructure, <em>always watched.</em>
          </h2>
          <p className="cine-chapter-desc" style={{ maxWidth: '580px', margin: '0 auto 40px' }}>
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

      {/* Colophon Footer */}
      <footer className="cine-footer">
        <div className="cine-container">
          <div className="cine-footer-grid">
            <div>
              <Link href="/" className="cine-brand" style={{ marginBottom: '16px' }}>
                <img
                  src="/branding/logo-icon.png"
                  alt="SiteReliant"
                  style={{ height: '32px', width: '32px', display: 'block', objectFit: 'contain' }}
                />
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
                <li><a href="#dashboard">Command Deck</a></li>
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
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span>Built by</span>
              <a
                href="https://salman2610.github.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="cine-author-link"
                title="Visit P Salmanul Faris's portfolio"
              >
                P SALMANUL FARIS
                <ArrowUpRight size={12} />
              </a>
            </div>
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
