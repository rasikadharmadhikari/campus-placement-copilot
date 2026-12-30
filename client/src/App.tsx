import { useEffect, useState } from 'react'

type HealthResponse = {
  status: 'ok' | 'error'
  server: 'ok'
  database: 'connected' | 'disconnected'
}

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [healthError, setHealthError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function checkHealth() {
      try {
        const response = await fetch('/api/health')
        const result: HealthResponse = await response.json()
        if (!cancelled) setHealth(result)
      } catch {
        if (!cancelled) setHealthError('Unable to reach the server.')
      }
    }

    void checkHealth()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-center text-slate-900">
      <section className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
          Project setup
        </p>
        <h1 className="mt-3 text-3xl font-bold">Campus Placement Copilot</h1>
        <p className="mt-3 text-slate-600">
          React, TypeScript, Vite, and Tailwind CSS are ready.
        </p>
        <p className="mt-2 text-sm text-slate-500">
          No product features have been added yet.
        </p>
        <div className="mt-6 rounded-lg bg-slate-50 p-4 text-left text-sm">
          <h2 className="font-semibold text-slate-800">System health</h2>
          {healthError ? (
            <p className="mt-2 text-red-700">{healthError}</p>
          ) : health ? (
            <>
              <p className="mt-2">
                Server: <span className="font-medium">online</span>
              </p>
              <p>
                Database:{' '}
                <span
                  className={
                    health.database === 'connected'
                      ? 'font-medium text-green-700'
                      : 'font-medium text-red-700'
                  }
                >
                  {health.database}
                </span>
              </p>
            </>
          ) : (
            <p className="mt-2 text-slate-600">Checking server and database...</p>
          )}
        </div>
      </section>
    </main>
  )
}

export default App
