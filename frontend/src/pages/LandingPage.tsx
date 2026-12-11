import { CheckCircle2, Ticket } from 'lucide-react';

export function LandingPage() {
  return (
    <main className="min-h-screen bg-[#17172B] text-[#F8F8FC] flex items-center justify-center px-6">
      <section className="max-w-xl w-full rounded-2xl border border-white/10 bg-white/5 p-8 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6C5CE7]/20 text-[#6C5CE7]">
            <Ticket className="h-6 w-6" aria-hidden="true" />
          </div>
          <span className="text-sm font-medium uppercase tracking-wider text-[#FF8A5B]">
            Incubyte TDD Kata
          </span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-[#F8F8FC]">
          Event Ticket Booking System
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[#F8F8FC]/80">
          Discover upcoming events, reserve seats with transactional consistency, and manage your
          bookings in one place.
        </p>

        <div className="mt-6 flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Application Status: Frontend Foundation Ready</span>
        </div>
      </section>
    </main>
  );
}

