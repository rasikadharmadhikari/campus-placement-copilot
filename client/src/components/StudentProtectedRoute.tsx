import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  AuthRequestError,
  getCurrentUser,
  type AuthUser,
} from '../lib/authApi'

type StudentProtectedRouteProps = {
  children: (user: AuthUser) => ReactNode
}

function StudentProtectedRoute({ children }: StudentProtectedRouteProps) {
  const navigate = useNavigate()
  const [status, setStatus] = useState<'loading' | 'authorized' | 'error'>(
    'loading',
  )
  const [user, setUser] = useState<AuthUser | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    async function checkAccess() {
      setStatus('loading')
      setError('')
      try {
        const user = await getCurrentUser()
        if (!active) return
        if (user.role !== 'student') {
          setStatus('error')
          setError('This page is available to students only.')
          return
        }
        setUser(user)
        setStatus('authorized')
      } catch (requestError) {
        if (!active) return
        if (
          requestError instanceof AuthRequestError &&
          requestError.status === 401
        ) {
          navigate('/login', { replace: true })
          return
        }
        setStatus('error')
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Unable to verify your account. Please try again.',
        )
      }
    }

    void checkAccess()
    return () => {
      active = false
    }
  }, [attempt, navigate])

  if (status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-700">
        <p aria-live="polite" role="status">
          Checking your account…
        </p>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Unable to open profile
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600" role="alert">
            {error}
          </p>
          {error !== 'This page is available to students only.' ? (
            <button
              className="mt-5 min-h-11 rounded-lg bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              onClick={() => setAttempt((current) => current + 1)}
              type="button"
            >
              Try again
            </button>
          ) : (
            <Navigate replace to="/dashboard" />
          )}
        </section>
      </main>
    )
  }

  return user ? children(user) : null
}

export default StudentProtectedRoute
