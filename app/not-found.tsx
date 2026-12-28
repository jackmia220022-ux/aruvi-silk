import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="paisley relative mx-auto flex min-h-[72vh] max-w-3xl flex-col items-center justify-center px-6 py-20 text-center">
      <p className="mono text-[#8f1016]">404 — Off the rail</p>
      <h1 className="display gold-text mt-4 text-6xl font-black leading-[.95] sm:text-8xl">This silk<br />slipped away.</h1>
      <p className="mt-5 max-w-md text-[#5c4038]">The page you are looking for is not on the rail. The twelve silks, however, are exactly where you left them.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/#rack" className="inline-flex min-h-11 items-center rounded-full bg-[#8f1016] px-7 py-3 font-semibold text-[#f7efe0] hover:bg-[#641220]">Back to the rack</Link>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-full border border-[#c9a227] px-7 py-3 font-semibold text-[#641220]">Home</Link>
      </div>
    </main>
  );
}
