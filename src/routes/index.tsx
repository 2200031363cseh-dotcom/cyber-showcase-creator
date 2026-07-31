import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Shield,
  Terminal,
  Cloud,
  Bug,
  Radar,
  Cpu,
  Mail,
  Phone,
  GraduationCap,
  Briefcase,
  BadgeCheck,
  ChevronRight,
} from "lucide-react";
import { BootIntro } from "@/components/BootIntro";
import { CyberAudio } from "@/components/CyberAudio";
import { MatrixRain } from "@/components/MatrixRain";
import { profile } from "@/data/profile";
import { useReveal, useTypedRotator } from "@/hooks/use-portfolio";

const TITLE = "V. S. Abhishek — Cybersecurity Analyst Portfolio";
const DESC =
  "Portfolio of V. S. Abhishek — Cybersecurity Analyst specialising in SOC operations, threat hunting, cloud security and penetration testing. CEHv12, CNSP, AWS Certified.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Portfolio,
});

const NAV = [
  { id: "about", label: "about" },
  { id: "skills", label: "skills" },
  { id: "projects", label: "projects" },
  { id: "certs", label: "certs" },
  { id: "training", label: "training" },
  { id: "contact", label: "contact" },
];

const SKILL_ICONS = [Shield, Bug, Terminal, Radar, Cpu, Cloud, Cloud, Terminal];

function SectionHeading({ index, title }: { index: string; title: string }) {
  return (
    <div className="reveal mb-10 flex items-end gap-4 border-b border-border pb-4">
      <span className="font-display text-xs tracking-[0.4em] text-neon">{index}</span>
      <h2 className="font-display text-xl tracking-[0.2em] text-foreground sm:text-2xl">
        {title}
      </h2>
      <span className="mb-1 hidden h-px flex-1 bg-gradient-to-r from-neon/50 to-transparent sm:block" />
    </div>
  );
}

function Portfolio() {
  const [booting, setBooting] = useState(true);
  const rootRef = useReveal<HTMLDivElement>();
  const typed = useTypedRotator(profile.taglines);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = booting ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [booting]);

  return (
    <div ref={rootRef} className="relative min-h-screen">
      {booting && <BootIntro onDone={() => setBooting(false)} />}
      <CyberAudio />


      {/* NAV */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled ? "border-b border-border bg-background/85 backdrop-blur-md" : ""
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <a href="#top" className="font-display text-sm tracking-[0.3em] text-neon text-glow">
            VSA<span className="text-cyan">_</span>
          </a>
          <nav className="hidden gap-6 text-[11px] uppercase tracking-[0.2em] text-muted-foreground md:flex">
            {NAV.map((n) => (
              <a key={n.id} href={`#${n.id}`} className="transition-colors hover:text-neon">
                {n.label}
              </a>
            ))}
          </nav>
          <a
            href={`mailto:${profile.email}`}
            className="clip-corner border border-neon/50 px-3 py-2 text-[10px] uppercase tracking-[0.2em] text-neon transition-all hover:bg-neon hover:text-primary-foreground"
          >
            hire me
          </a>
        </div>
      </header>

      {/* HERO */}
      <section id="top" className="crt relative flex min-h-screen items-center overflow-hidden">
        <MatrixRain opacity={0.12} />
        <div className="pointer-events-none absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-neon/10 blur-[120px]" />
        <div className="pointer-events-none absolute -right-40 bottom-1/4 h-96 w-96 rounded-full bg-cyan/10 blur-[120px]" />

        <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-5 pb-20 pt-32 lg:grid-cols-[1.25fr_1fr] lg:items-center">
          <div>
            <p className="reveal mb-5 inline-flex items-center gap-2 border border-border px-3 py-1.5 text-[10px] uppercase tracking-[0.3em] text-cyan">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neon" />
              available · immediate joiner
            </p>
            <h1 className="reveal font-display text-4xl leading-[1.05] tracking-[0.06em] sm:text-6xl lg:text-7xl">
              <span className="gradient-text">V. S.</span>
              <br />
              <span className="text-foreground text-glow">ABHISHEK</span>
            </h1>
            <p className="reveal mt-5 h-7 text-lg text-neon sm:text-xl">
              &gt; {typed}
              <span className="animate-blink">_</span>
            </p>
            <p className="reveal mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {profile.summary}
            </p>

            <div className="reveal mt-8 flex flex-wrap gap-3">
              <a
                href="#projects"
                className="clip-corner bg-neon px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                view projects
              </a>
              <a
                href="#contact"
                className="clip-corner border border-border px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-foreground transition-colors hover:border-cyan hover:text-cyan"
              >
                contact
              </a>
            </div>

            <div className="reveal mt-12 grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
              {profile.stats.map((s) => (
                <div key={s.label} className="bg-background/70 px-4 py-5 text-center">
                  <div className="font-display text-2xl text-neon">{s.value}</div>
                  <div className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="reveal relative hidden lg:block">
            <div className="panel clip-corner animate-float p-6">
              <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
                <span className="h-2 w-2 rounded-full bg-destructive" />
                <span className="h-2 w-2 rounded-full bg-amber" />
                <span className="h-2 w-2 rounded-full bg-neon" />
                <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  operator.json
                </span>
              </div>
              <pre className="text-[11px] leading-relaxed text-muted-foreground">
{`{
  "callsign": "`}<span className="text-neon">VSA</span>{`",
  "role": "`}<span className="text-cyan">Cybersecurity Analyst</span>{`",
  "clearance": "`}<span className="text-magenta">CEHv12 · CNSP · CCEP</span>{`",
  "cloud": ["AWS", "Azure"],
  "siem": ["Splunk", "QRadar", "Sentinel"],
  "focus": [
    "`}<span className="text-neon">SOC L1/L2</span>{`",
    "`}<span className="text-neon">Threat Hunting</span>{`",
    "`}<span className="text-neon">Pentesting</span>{`"
  ],
  "status": "`}<span className="text-amber">READY</span>{`"
}`}
              </pre>
            </div>
            <div className="pointer-events-none absolute -inset-6 -z-10 animate-spin-slow rounded-full border border-dashed border-neon/15" />
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading index="01" title="ABOUT / MISSION" />
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="reveal panel clip-corner p-6 lg:col-span-2">
            <p className="text-sm leading-relaxed text-muted-foreground">
              I defend systems by thinking like the people who attack them. My work sits across the
              blue and red divide — triaging alerts in Splunk and Sentinel, hunting with MITRE
              ATT&amp;CK, running full-scope penetration tests with Burp and Metasploit, and
              hardening AWS and Azure environments with least-privilege IAM and continuous
              compliance auditing.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Alongside operations, I automate the boring parts: Python tooling for API threat
              enrichment, recon pipelines and ML-based detection. Everything I build is documented
              for both executives and engineers.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {profile.targets.map((t) => (
                <span
                  key={t}
                  className="border border-neon/40 px-3 py-1.5 text-[10px] uppercase tracking-[0.15em] text-neon"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="reveal panel clip-corner space-y-5 p-6">
            <div className="flex items-start gap-3">
              <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
              <div>
                <div className="text-sm text-foreground">{profile.education.degree}</div>
                <div className="mt-1 text-xs text-muted-foreground">{profile.education.school}</div>
                <div className="mt-1 text-xs text-neon">
                  {profile.education.period} · CGPA {profile.education.cgpa}
                </div>
              </div>
            </div>
            <div className="h-px bg-border" />
            {profile.education.points.map((p) => (
              <p key={p} className="text-xs leading-relaxed text-muted-foreground">
                {p}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* SKILLS */}
      <section id="skills" className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading index="02" title="ARSENAL" />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {profile.skills.map((group, i) => {
            const Icon = SKILL_ICONS[i % SKILL_ICONS.length];
            return (
              <div
                key={group.title}
                className="reveal panel clip-corner group p-5 transition-all duration-300 hover:-translate-y-1 hover:border-neon/60"
                style={{ transitionDelay: `${(i % 3) * 60}ms` }}
              >
                <div className="mb-4 flex items-center gap-3">
                  <Icon className="h-4 w-4 text-neon transition-transform group-hover:scale-125" />
                  <h3 className="text-sm uppercase tracking-[0.15em] text-foreground">
                    {group.title}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((it) => (
                    <span
                      key={it}
                      className="border border-border bg-secondary/50 px-2 py-1 text-[10px] text-muted-foreground transition-colors hover:border-cyan/60 hover:text-cyan"
                    >
                      {it}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* PROJECTS */}
      <section id="projects" className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading index="03" title="OPERATIONS / PROJECTS" />
        <div className="space-y-6">
          {profile.projects.map((p) => (
            <article
              key={p.id}
              className="reveal panel clip-corner group relative overflow-hidden p-6 transition-all duration-300 hover:border-neon/60 sm:p-8"
            >
              <span className="pointer-events-none absolute right-4 top-2 font-display text-6xl text-neon/5 sm:text-8xl">
                {p.id}
              </span>
              <div className="relative">
                <h3 className="font-display text-xl tracking-[0.12em] text-neon group-hover:text-glow sm:text-2xl">
                  {p.name}
                </h3>
                <p className="mt-1 text-xs uppercase tracking-[0.15em] text-cyan">{p.subtitle}</p>
                <ul className="mt-5 space-y-2.5">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
                      <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-neon" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {p.stack.map((s) => (
                    <span
                      key={s}
                      className="border border-magenta/30 px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-magenta"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CERTS + EXPERIENCE */}
      <section id="certs" className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading index="04" title="CREDENTIALS" />
        <div className="grid gap-5 md:grid-cols-2">
          {profile.certifications.map((c) => (
            <div
              key={c.name}
              className="reveal panel clip-corner flex items-start gap-4 p-5 transition-colors hover:border-cyan/60"
            >
              <BadgeCheck
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  c.status === "Certified" ? "text-neon" : "text-amber"
                }`}
              />
              <div>
                <div className="text-sm text-foreground">{c.name}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {c.issuer} · {c.date}
                </div>
                <span
                  className={`mt-2 inline-block border px-2 py-0.5 text-[9px] uppercase tracking-[0.2em] ${
                    c.status === "Certified"
                      ? "border-neon/40 text-neon"
                      : "border-amber/40 text-amber"
                  }`}
                >
                  {c.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16">
          <SectionHeading index="05" title="EXPERIENCE" />
          {profile.experience.map((e) => (
            <div key={e.role} className="reveal panel clip-corner p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Briefcase className="h-4 w-4 text-neon" />
                  <h3 className="text-base text-foreground">{e.role}</h3>
                </div>
                <span className="text-xs text-cyan">{e.period}</span>
              </div>
              <p className="mt-1 pl-7 text-xs text-muted-foreground">{e.org}</p>
              <ul className="mt-4 space-y-2 pl-7">
                {e.points.map((pt) => (
                  <li key={pt} className="flex gap-2 text-sm text-muted-foreground">
                    <span className="text-neon">·</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* TRAINING */}
      <section id="training" className="mx-auto max-w-6xl px-5 py-24">
        <SectionHeading index="06" title="ADVANCED TRAINING" />
        <div className="reveal mb-8">
          <h3 className="text-base text-foreground">{profile.training.title}</h3>
          <p className="mt-1 text-xs text-cyan">{profile.training.org}</p>
          <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
            Dedicated 24×7 enterprise lab rack with 300+ tools — Cisco, Splunk, Datadog, AWS, Azure,
            Kali Linux, Fortinet. No shared machines, no simulations.
          </p>
        </div>
        <div className="relative border-l border-border pl-6">
          {profile.training.modules.map((m) => (
            <div key={m.code} className="reveal relative pb-8 last:pb-0">
              <span className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full bg-neon shadow-[0_0_12px_var(--neon)]" />
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-display text-xs tracking-[0.2em] text-neon">{m.code}</span>
                <h4 className="text-sm text-foreground">{m.name}</h4>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="crt relative overflow-hidden py-28">
        <MatrixRain opacity={0.1} />
        <div className="relative mx-auto max-w-3xl px-5 text-center">
          <p className="reveal text-[10px] uppercase tracking-[0.4em] text-cyan">
            establish connection
          </p>
          <h2 className="reveal mt-4 font-display text-3xl tracking-[0.1em] sm:text-5xl">
            <span className="gradient-text">LET&apos;S SECURE IT</span>
          </h2>
          <p className="reveal mx-auto mt-5 max-w-xl text-sm text-muted-foreground">
            Open to Cybersecurity Analyst, SOC Analyst L1/L2, Cloud Security and Junior Penetration
            Tester roles. Open to relocation · immediate joiner.
          </p>
          <div className="reveal mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href={`mailto:${profile.email}`}
              className="panel clip-corner flex items-center gap-3 px-6 py-4 text-sm text-foreground transition-colors hover:border-neon hover:text-neon"
            >
              <Mail className="h-4 w-4 text-neon" />
              {profile.email}
            </a>
            <a
              href={`tel:${profile.phone.replace(/\s/g, "")}`}
              className="panel clip-corner flex items-center gap-3 px-6 py-4 text-sm text-foreground transition-colors hover:border-cyan hover:text-cyan"
            >
              <Phone className="h-4 w-4 text-cyan" />
              {profile.phone}
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:flex-row">
          <span>© 2026 V. S. Abhishek</span>
          <span className="text-neon">session encrypted · aes-256</span>
        </div>
      </footer>
    </div>
  );
}
