"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/i18n";
import { getRelativeLuminance } from "@/lib/color-shared";

type Burst = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
};

function readCssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function resolveCelebrationColors(): string[] {
  return [
    "#FFE56A",
    "#FF8A00",
    readCssVar("--app-fgreen", "#6BCB77"),
    readCssVar("--app-primary-foreground", "#FFFFFF"),
    readCssVar("--app-pgreen", "#2E8B57"),
    readCssVar("--app-tblue", "#2F80ED"),
    "#FF4D6D",
  ];
}

export default function PledgeCelebration({
  amountLabel,
  campaignTitle,
  backerName,
  isAnonymous = false,
  onClose,
}: {
  amountLabel: string;
  campaignTitle?: string | null;
  backerName?: string | null;
  isAnonymous?: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const brandName = t("brand.name");
  const supporterLabel = isAnonymous ? "Giọt nước thiện lành" : backerName?.trim() || "Khách ủng hộ";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const colors = resolveCelebrationColors();
    const ringColor = readCssVar("--app-celebrate-gold", "#FFE56A");
    let frame = 0;
    let running = true;
    const particles: Burst[] = [];
    const rings: Array<{ x: number; y: number; r: number; life: number }> = [];
    const resize = () => {
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    };
    resize();
    window.addEventListener("resize", resize);
    const spawn = (originX: number, originY: number) => {
      rings.push({ x: originX, y: originY, r: 12, life: 26 });
      for (let index = 0; index < 72; index += 1) {
        const angle = (Math.PI * 2 * index) / 72 + Math.random() * 0.25;
        const speed = 4 + Math.random() * 11;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          life: 55 + Math.random() * 45,
          color: colors[index % colors.length],
          size: 2 + Math.random() * 4.5,
        });
      }
    };
    const draw = () => {
      if (!running) return;
      const width = canvas.width;
      const height = canvas.height;
      context.clearRect(0, 0, width, height);
      if (frame % 14 === 0) {
        spawn(width * (0.15 + Math.random() * 0.7), height * (0.12 + Math.random() * 0.42));
      }
      for (let index = rings.length - 1; index >= 0; index -= 1) {
        const ring = rings[index];
        ring.r += 18 * window.devicePixelRatio;
        ring.life -= 1;
        if (ring.life <= 0) {
          rings.splice(index, 1);
          continue;
        }
        context.globalAlpha = Math.max(ring.life / 30, 0);
        context.strokeStyle = ringColor;
        context.lineWidth = 3 * window.devicePixelRatio;
        context.beginPath();
        context.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        context.stroke();
      }
      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.x += particle.vx * window.devicePixelRatio;
        particle.y += particle.vy * window.devicePixelRatio;
        particle.vy += 0.08;
        particle.life -= 1;
        if (particle.life <= 0) {
          particles.splice(index, 1);
          continue;
        }
        context.globalAlpha = Math.max(particle.life / 80, 0);
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size * window.devicePixelRatio, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      frame += 1;
      requestAnimationFrame(draw);
    };
    spawn(window.innerWidth * 0.5 * window.devicePixelRatio, window.innerHeight * 0.28 * window.devicePixelRatio);
    draw();
    return () => {
      running = false;
      window.removeEventListener("resize", resize);
    };
  }, []);

  const shareCard = async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");
    if (!context) return;
    const dblueCandidate = readCssVar("--app-dblue", "#06281A");
    const dblueLum = getRelativeLuminance(dblueCandidate);
    const stop0 = dblueLum !== null && dblueLum <= 0.25 ? dblueCandidate : "#06281A";

    const pgreenCandidate = readCssVar("--app-pgreen", "#0E6B3A");
    const pgreenLum = getRelativeLuminance(pgreenCandidate);
    const stop1 = pgreenLum !== null && pgreenLum <= 0.35 ? pgreenCandidate : "#0E6B3A";

    const stop2 = readCssVar("--app-fgreen", "#F4C430");

    const fgCandidate = readCssVar("--app-primary-foreground", "#FFFFFF");
    const fgLum = getRelativeLuminance(fgCandidate);

    const gradient = context.createLinearGradient(0, 0, 1080, 1350);
    gradient.addColorStop(0, stop0);
    gradient.addColorStop(0.5, stop1);
    gradient.addColorStop(1, stop2);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1080, 1350);
    context.fillStyle = fgLum !== null && fgLum >= 0.7 ? fgCandidate : "#FFFFFF";
    context.font = "700 42px sans-serif";
    context.fillText(brandName.toLocaleUpperCase("vi-VN"), 80, 160);
    context.font = "900 92px sans-serif";
    context.fillText("KINDNESS", 80, 520);
    context.fillText("LANDED", 80, 630);
    context.font = "700 54px sans-serif";
    context.fillText(amountLabel, 80, 780);
    context.font = "500 36px sans-serif";
    const title = campaignTitle || "Một chiến dịch tử tế";
    context.fillText(title.slice(0, 42), 80, 860);
    context.font = "700 34px sans-serif";
    context.fillText(`Người ủng hộ: ${supporterLabel}`.slice(0, 44), 80, 940);
    context.font = "600 28px sans-serif";
    context.fillText("I just backed this. Your turn.", 80, 1180);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const file = new File([blob], "backed-tu-te.png", { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: "Pledge successful", text: `I just backed ${title}` });
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "backed-tu-te.png";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[80] overflow-hidden bg-[var(--app-celebrate-bg,#04140C)] text-white">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(255,229,106,0.38),transparent_58%)]" />
      <div ref={cardRef} className="relative z-10 flex min-h-full flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-xs font-black uppercase tracking-[0.45em] text-[var(--app-celebrate-gold,#FFE56A)]">{brandName}</p>
        <h2 className="mt-6 font-black leading-none tracking-tight text-[18vw] sm:text-8xl">
          BÙNG NỔ
          <span className="block text-fgreen">TỬ TẾ</span>
        </h2>
        <p className="mt-6 text-3xl font-black text-[var(--app-celebrate-gold,#FFE56A)] sm:text-5xl">{amountLabel}</p>
        <p className="mt-3 max-w-xl text-lg font-semibold text-white/85">{campaignTitle || "Bạn vừa tiếp sức cho một chiến dịch"}</p>
        <p className="mt-4 rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm font-bold text-white/90">
          Người ủng hộ: <span className="text-[var(--app-celebrate-gold,#FFE56A)]">{supporterLabel}</span>
        </p>
        <p className="mt-8 max-w-md text-sm text-white/70">Screenshot this and send it to someone you want to bring along.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={shareCard} className="rounded-full bg-[var(--app-celebrate-gold,#FFE56A)] px-6 py-3 text-sm font-black text-[var(--app-celebrate-bg,#04140C)]">Share image</button>
          <button type="button" onClick={onClose} className="rounded-full border border-white/30 px-6 py-3 text-sm font-bold text-white">View receipt</button>
        </div>
      </div>
    </div>
  );
}
