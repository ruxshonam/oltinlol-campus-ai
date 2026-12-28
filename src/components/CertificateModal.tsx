import React, { useMemo, useRef, useState } from 'react';
import { Award, Download, Printer, Sparkles, X, Check } from 'lucide-react';

interface CertificateModalProps {
  studentName: string;
  courseName: string;
  grade: string;
  learnedSummary?: string;
  onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  studentName,
  courseName,
  grade,
  learnedSummary,
  onClose,
}) => {
  const certRef = useRef<HTMLDivElement>(null);
  const [downloaded, setDownloaded] = useState(false);

  const certNumber = useMemo(
    () => `CA-${Math.floor(100000 + Math.random() * 900000)}-2026`,
    []
  );

  const currentDate = useMemo(
    () =>
      new Date().toLocaleDateString('uz-UZ', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    const W = 1400;
    const H = 990;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.5, '#1e1b4b');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial glow
    const glow = ctx.createRadialGradient(W / 2, H / 2 - 40, 40, W / 2, H / 2 - 40, 520);
    glow.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
    glow.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Outer & inner golden borders
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
    ctx.lineWidth = 10;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a5b4fc';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('CAMPUS AI ACADEMY', W / 2, 138);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText("Oltinko'l Tumanidagi Zamonaviy IT Akademiya (Andijon viloyati)", W / 2, 174);

    // Main title
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 62px Georgia, serif';
    ctx.fillText('RASMIY SERTIFIKAT', W / 2, 270);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px monospace';
    ctx.fillText('CERTIFICATE OF ACHIEVEMENT', W / 2, 308);

    // Subtitle
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('Ushbu sertifikat tasdiqlaydiki, quyidagi o‘quvchi:', W / 2, 378);

    // Student Name
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(studentName.slice(0, 42), W / 2, 460);

    // Gold underline
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 320, 486);
    ctx.lineTo(W / 2 + 320, 486);
    ctx.stroke();

    // Description
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(`"${courseName.slice(0, 60)}"`, W / 2, 548);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`Natija: ${grade}`, W / 2, 594);

    if (learnedSummary) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '18px system-ui, sans-serif';
      const trimmed =
        learnedSummary.length > 90 ? `${learnedSummary.slice(0, 90)}...` : learnedSummary;
      ctx.fillText(`O'rganilgan mavzular: ${trimmed}`, W / 2, 640);
    }

    // Seal
    ctx.beginPath();
    ctx.arc(W / 2, 760, 56, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('VERIFIED', W / 2, 766);

    // Signatures
    ctx.fillStyle = '#a5b4fc';
    ctx.font = 'italic bold 26px Georgia, serif';
    ctx.fillText('Nurasyit', 300, 770);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(180, 786);
    ctx.lineTo(420, 786);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Akademiya Ustozi', 300, 816);

    ctx.fillStyle = '#67e8f9';
    ctx.font = 'italic bold 26px Georgia, serif';
    ctx.fillText('Campus AI Academy', W - 300, 770);
    ctx.beginPath();
    ctx.moveTo(W - 420, 786);
    ctx.lineTo(W - 180, 786);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Akademiya Ma’muriyati', W - 300, 816);

    // Footer
    ctx.fillStyle = '#64748b';
    ctx.font = '16px monospace';
    ctx.fillText(
      `${certNumber}  ·  ${currentDate}  ·  +998 93 038 25 24  ·  +998 93 263 34 56`,
      W / 2,
      900
    );

    const link = document.createElement('a');
    link.download = `Campus-AI-Sertifikat-${studentName.replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto print:bg-white print:p-0">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 max-w-3xl w-full shadow-2xl relative my-8 print:border-0 print:shadow-none print:m-0 print:rounded-none">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Yopish"
          className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer print:hidden"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800 mb-6 pr-10 print:hidden">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-white text-base">Rasmiy Sertifikat</h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {downloaded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Yuklandi!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Rasm (PNG) yuklash</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Chop etish / PDF</span>
            </button>
          </div>
        </div>

        {/* Certificate Canvas / Card */}
        <div
          ref={certRef}
          className="relative rounded-3xl p-7 sm:p-11 border-8 border-double border-amber-500/45 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950 text-center shadow-2xl overflow-hidden"
        >
          {/* Gold corner ornaments */}
          <div className="absolute top-3 left-3 w-11 h-11 border-t-2 border-l-2 border-amber-400/60" />
          <div className="absolute top-3 right-3 w-11 h-11 border-t-2 border-r-2 border-amber-400/60" />
          <div className="absolute bottom-3 left-3 w-11 h-11 border-b-2 border-l-2 border-amber-400/60" />
          <div className="absolute bottom-3 right-3 w-11 h-11 border-b-2 border-r-2 border-amber-400/60" />

          {/* Academy Header */}
          <div className="mb-5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 via-indigo-500 to-cyan-400 p-0.5 mx-auto mb-3 shadow-xl flex items-center justify-center">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-amber-400" />
              </div>
            </div>
            <h4 className="text-sm font-extrabold tracking-widest text-indigo-300 uppercase font-mono">
              CAMPUS AI ACADEMY
            </h4>
            <p className="text-[11px] text-slate-400">
              Oltinko‘l Tumanidagi Zamonaviy IT Akademiya (Andijon viloyati)
            </p>
          </div>

          {/* Certificate Title */}
          <h2 className="text-2xl sm:text-4xl font-serif font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 uppercase mb-1.5">
            RASMIY SERTIFIKAT
          </h2>
          <p className="text-[11px] font-mono tracking-widest text-slate-400 uppercase mb-5">
            CERTIFICATE OF ACADEMIC ACHIEVEMENT
          </p>

          <p className="text-xs text-slate-300 italic mb-2">
            Ushbu hujjat tasdiqlaydiki, quyidagi o‘quvchi:
          </p>

          {/* Student Name */}
          <div className="text-2xl sm:text-3xl font-bold font-serif text-white border-b-2 border-amber-500/50 pb-2 max-w-md mx-auto mb-4 tracking-wide">
            {studentName}
          </div>

          <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed mb-3">
            Campus AI Academy o‘quv dasturi bo‘yicha{' '}
            <strong className="text-indigo-300 font-bold">“{courseName}”</strong> sinovini{' '}
            <strong className="text-amber-400 font-bold">{grade}</strong> natija bilan muvaffaqiyatli topshirdi.
          </p>

          {learnedSummary && (
            <p className="text-[11px] text-cyan-200/85 max-w-lg mx-auto bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 mb-4 leading-relaxed">
              <strong className="text-slate-300">O‘rganilgan mavzular:</strong>{' '}
              {learnedSummary.slice(0, 180)}
              {learnedSummary.length > 180 ? '...' : ''}
            </p>
          )}

          {/* Signatures & Seal */}
          <div className="grid grid-cols-3 gap-4 pt-6 mt-5 border-t border-slate-800/80 items-end text-xs">
            <div className="text-center">
              <div className="font-serif italic text-indigo-300 font-bold text-sm mb-1">
                Nurasyit
              </div>
              <div className="border-t border-slate-700 pt-1 text-[10px] sm:text-[11px] text-slate-400">
                Akademiya Ustozi
              </div>
            </div>

            <div className="flex flex-col items-center justify-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-4 border-amber-400 bg-amber-500/10 flex flex-col items-center justify-center shadow-lg shadow-amber-500/20">
                <Award className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" />
                <span className="text-[8px] font-black text-amber-300 uppercase tracking-tighter">
                  VERIFIED
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-500 mt-1">{certNumber}</span>
            </div>

            <div className="text-center">
              <div className="font-serif italic text-cyan-300 font-bold text-sm mb-1">
                Campus AI
              </div>
              <div className="border-t border-slate-700 pt-1 text-[10px] sm:text-[11px] text-slate-400">
                Akademiya Ma’muriyati
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-500 font-mono mt-5 tabular-nums">
            {currentDate} · Oltinko‘l, Andijon · +998 93 038 25 24 · +998 93 263 34 56
          </div>
        </div>
      </div>
    </div>
  );
};
