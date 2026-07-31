import { useEffect, useMemo, useRef, useState } from "react";
import { MatrixRain } from "./MatrixRain";
import { profile } from "@/data/profile";

type Line = { at: number; text: string; tone?: "ok" | "warn" | "dim" | "hot" };

const LINES: Line[] = [
  { at: 200, text: "$ ./init --profile v.s.abhishek", tone: "dim" },
  { at: 700, text: "[BOOT] establishing secure channel ......... OK", tone: "ok" },
  { at: 1250, text: "[AUTH] handshake AES-256 / TLS 1.3 ........ OK", tone: "ok" },
  { at: 1850, text: "[SCAN] enumerating operator capabilities ..", tone: "dim" },
  { at: 2500, text: "  > SOC Operations ............ ONLINE", tone: "ok" },
  { at: 3000, text: "  > Threat Hunting / MITRE ATT&CK  ONLINE", tone: "ok" },
  { at: 3500, text: "  > Penetration Testing ....... ONLINE", tone: "ok" },
  { at: 4000, text: "  > Cloud Security (AWS / Azure)   ONLINE", tone: "ok" },
  { at: 4500, text: "  > SIEM: Splunk · QRadar · Sentinel · Wazuh", tone: "ok" },
  { at: 5000, text: "  > Security Automation (Python)   ONLINE", tone: "ok" },
  { at: 5500, text: "[CERT] CEHv12 · CNSP · CCEP · AWS CCP .... VALID", tone: "hot" },
  { at: 5900, text: "[CERT] CPENT · CEHv13 Practical ..... IN PROGRESS", tone: "warn" },
  { at: 6200, text: "[EDU ] B.Tech CSE — KL University · CGPA 9.15", tone: "dim" },
  { at: 6900, text: "[PROJ] GHOST · CyberLock · RFP Analyzer .. LOADED", tone: "ok" },
  { at: 7600, text: "[WARN] 0 threats detected in this session", tone: "warn" },
  { at: 8200, text: "[DONE] operator profile decrypted", tone: "ok" },
  { at: 8800, text: "$ launching portfolio interface ...", tone: "dim" },
];

const TOTAL = 10000;

export function BootIntro({ onDone }: { onDone: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const started = useRef(Date.now());
  const finished = useRef(false);

  const finish = useMemo(
    () => () => {
      if (finished.current) return;
      finished.current = true;
      setLeaving(true);
      window.setTimeout(onDone, 650);
    },
    [onDone],
  );

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const e = Date.now() - started.current;
      setElapsed(e);
      if (e >= TOTAL) finish();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finish]);

  const visible = LINES.filter((l) => elapsed >= l.at);
  const progress = Math.min(100, (elapsed / TOTAL) * 100);
  const revealName = elapsed > 8600;

  const tone = (t?: Line["tone"]) =>
    t === "warn"
      ? "text-amber"
      : t === "hot"
        ? "text-magenta"
        : t === "dim"
          ? "text-muted-foreground"
          : "text-neon";

  return (
    <div
      className={`crt fixed inset-0 z-50 overflow-hidden bg-background transition-opacity duration-700 ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <MatrixRain opacity={0.28} />
      <div className="animate-scanline pointer-events-none absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-neon/10 to-transparent" />

      <div className="relative flex h-full flex-col items-center justify-center px-5">
        <div className="w-full max-w-2xl">
          <div className="panel clip-corner p-5 sm:p-7">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3 text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              <span>secure_terminal</span>
              <span className="text-neon">{Math.round(progress)}%</span>
            </div>

            <div className="h-[280px] space-y-1 overflow-hidden text-[12px] leading-relaxed sm:text-[13px]">
              {visible.map((l) => (
                <div key={l.text} className={`animate-rise ${tone(l.tone)}`}>
                  {l.text}
                </div>
              ))}
              <span className="animate-blink inline-block text-neon">█</span>
            </div>

            <div className="mt-5 h-[3px] w-full bg-secondary">
              <div
                className="h-full transition-[width] duration-100"
                style={{ width: `${progress}%`, background: "var(--gradient-neon)" }}
              />
            </div>
          </div>

          <div
            className={`mt-8 text-center transition-all duration-700 ${
              revealName ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            <h1 className="font-display text-2xl tracking-[0.25em] text-neon text-glow sm:text-4xl">
              {profile.name}
            </h1>
            <p className="mt-2 text-xs uppercase tracking-[0.35em] text-cyan">
              {profile.role}
            </p>
          </div>

          <div className="mt-8 text-center">
            <button
              onClick={finish}
              className="border border-border px-4 py-2 text-[11px] uppercase tracking-[0.25em] text-muted-foreground transition-colors hover:border-neon hover:text-neon"
            >
              skip intro →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
