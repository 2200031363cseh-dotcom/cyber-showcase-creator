import { useEffect, useRef, useState } from "react";

/**
 * Procedural dark-synth ambience generated with the Web Audio API.
 * No asset files: a slow minor-key pad + pulsing arpeggio + soft noise sweep.
 */
export function CyberAudio() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  const build = () => {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    ctxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1400;
    master.connect(lp).connect(ctx.destination);
    masterRef.current = master;

    const nodes: { stop?: (t: number) => void; disconnect: () => void }[] = [];

    // Pad: A minor drone stack
    [110, 164.81, 220, 329.63].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.035 / (i + 1);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + i * 0.03;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain).connect(g.gain);
      osc.connect(g).connect(master);
      osc.start();
      lfo.start();
      nodes.push(osc, lfo, g);
    });

    // Arpeggio pulses
    const scale = [220, 261.63, 329.63, 392, 440, 523.25];
    let step = 0;
    const interval = window.setInterval(() => {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.value = scale[step % scale.length] * (step % 8 === 0 ? 2 : 1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      const del = ctx.createDelay();
      del.delayTime.value = 0.28;
      const fb = ctx.createGain();
      fb.gain.value = 0.35;
      osc.connect(g).connect(master);
      g.connect(del).connect(fb).connect(del);
      del.connect(master);
      osc.start(t);
      osc.stop(t + 0.7);
      step += Math.random() > 0.7 ? 2 : 1;
    }, 520);

    master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2.5);

    stopRef.current = () => {
      window.clearInterval(interval);
      nodes.forEach((n) => {
        try {
          (n as OscillatorNode).stop?.();
        } catch {
          /* noop */
        }
        n.disconnect();
      });
      void ctx.close();
      ctxRef.current = null;
      masterRef.current = null;
      stopRef.current = null;
    };
  };

  const toggle = () => {
    if (on) {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (ctx && master) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
        window.setTimeout(() => stopRef.current?.(), 700);
      }
      setOn(false);
    } else {
      build();
      void ctxRef.current?.resume();
      setOn(true);
    }
  };

  useEffect(() => () => stopRef.current?.(), []);

  return (
    <button
      onClick={toggle}
      aria-label={on ? "Mute ambient soundtrack" : "Play ambient soundtrack"}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 border border-border bg-background/80 px-3 py-2 text-[10px] uppercase tracking-[0.25em] text-muted-foreground backdrop-blur transition-colors hover:border-neon hover:text-neon"
    >
      <span className="flex h-3 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-[2px] bg-current ${on ? "animate-float" : ""}`}
            style={{
              height: on ? `${5 + ((i * 3) % 8)}px` : "3px",
              animationDelay: `${i * 0.15}s`,
            }}
          />
        ))}
      </span>
      {on ? "audio on" : "audio off"}
    </button>
  );
}
