import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type AuthLayoutProps = {
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}

function AuthLayout({
  title,
  description,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100 via-slate-50 to-slate-100 px-4 py-8 text-slate-900 sm:px-6">
      <div className="w-full max-w-md">
        <Link
          className="mx-auto flex w-fit items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
          to="/login"
        >
          <span className="flex size-11 items-center justify-center rounded-xl bg-blue-700 text-lg font-bold text-white shadow-sm">
            C
          </span>
          <span className="text-lg font-bold tracking-tight">
            Campus Placement Copilot
          </span>
        </Link>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          <header>
            <p className="text-sm font-semibold text-blue-700">
              Student &amp; coordinator portal
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {description}
            </p>
          </header>
          <div className="mt-7">{children}</div>
          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            {footer}
          </div>
        </section>

        <p className="mt-6 text-center text-xs leading-5 text-slate-500">
          Your account information is handled securely. Never share your
          password with anyone.
        </p>
      </div>
    </main>
  )
}

export default AuthLayout
