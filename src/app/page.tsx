import Link from "next/link";
import Image from "next/image";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-16 relative overflow-hidden">
      {/* Background texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage:
            "linear-gradient(#E2E2E0 1px, transparent 1px), linear-gradient(90deg, #E2E2E0 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="hazard-strip w-full max-w-3xl mb-14" />

      <div className="relative panel px-10 py-14 sm:px-16 sm:py-16 max-w-3xl w-full flex flex-col items-center text-center">
        <span className="rivet" style={{ top: 10, left: 10 }} />
        <span className="rivet" style={{ top: 10, right: 10 }} />
        <span className="rivet" style={{ bottom: 10, left: 10 }} />
        <span className="rivet" style={{ bottom: 10, right: 10 }} />

        <Image
          src="/logo-mpi.png"
          alt="Logo PT Mikron Presisi Indonesia"
          width={220}
          height={150}
          priority
          className="mb-8 drop-shadow-[0_0_18px_rgba(196,30,42,0.35)]"
        />

        <p className="label-tag mb-3">PT Mikron Presisi Indonesia</p>
        <h1 className="font-display font-semibold uppercase text-3xl sm:text-4xl tracking-wide leading-tight mb-4">
          Sistem Digitalisasi
          <br />
          <span className="text-mpi-red">Preventive Maintenance</span>
        </h1>

        <p className="text-mpi-ash font-body text-sm sm:text-base tracking-[0.15em] uppercase mb-10">
          Precision. Competence. Creativity.
        </p>

        <Link
          href="/dashboard"
          className="btn-primary px-8 py-3 rounded-sm font-display uppercase tracking-wide text-sm"
        >
          Masuk ke Dashboard →
        </Link>

        <div className="hazard-strip w-full mt-14" />

        <p className="label-tag mt-6">
          Divisi Maintenance &middot; Mesin CNC MC14 – MC39
        </p>
      </div>
    </main>
  );
}
