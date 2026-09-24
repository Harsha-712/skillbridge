export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50">
      <nav className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <h1 className="text-2xl font-bold text-slate-900">
            SkillBridge
          </h1>

          <div className="flex gap-3">
            <a
              href="/login"
              className="rounded-lg px-4 py-2 text-slate-700 hover:bg-slate-100"
            >
              Login
            </a>

            <a
              href="/register"
              className="rounded-lg bg-slate-900 px-4 py-2 text-white hover:bg-slate-800"
            >
              Register
            </a>
          </div>
        </div>
      </nav>

      <section className="mx-auto flex min-h-[80vh] max-w-7xl items-center px-6">
        <div className="max-w-3xl">
          <p className="mb-4 font-semibold text-blue-600">
            INDUSTRY GAP ANALYZER
          </p>

          <h2 className="text-5xl font-bold leading-tight text-slate-900">
            Bridge the gap between your skills and industry requirements.
          </h2>

          <p className="mt-6 text-lg leading-8 text-slate-600">
            SkillBridge analyzes your skills, identifies missing industry
            requirements, calculates your readiness, and provides a
            personalized learning roadmap.
          </p>

          <div className="mt-8 flex gap-4">
            <a
              href="/register"
              className="rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-800"
            >
              Get Started
            </a>

            <a
              href="/login"
              className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100"
            >
              Login
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}