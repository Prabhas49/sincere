export default function LetterLoading() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex items-center justify-center relative overflow-hidden first-paint-dark">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.08),transparent_45%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.02),transparent_40%,rgba(0,0,0,0.08))]" />
      <div className="relative z-10 text-center px-6">
        <div className="mx-auto h-12 w-12 rounded-full border border-white/20 border-t-white/80 animate-spin" />
        <p className="mt-4 text-sm font-bold uppercase tracking-[0.28em] text-white/70">Opening Tribute</p>
      </div>
    </div>
  );
}
