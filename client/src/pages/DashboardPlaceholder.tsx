import { Link, useLocation } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import StudentNavigation from '../components/StudentNavigation'
import type { AuthUser } from '../lib/authApi'

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) return false
  return (
    'name' in value &&
    typeof value.name === 'string' &&
    'role' in value &&
    (value.role === 'student' || value.role === 'admin')
  )
}

function DashboardPlaceholder() {
  const location = useLocation()
  const state = location.state
  const user =
    typeof state === 'object' && state !== null && 'user' in state
      ? state.user
      : undefined

  return (
    <>
      {isAuthUser(user) && user.role === 'student' && (
        <StudentNavigation currentPage="dashboard" />
      )}
      <AuthLayout
        description="This is a temporary landing page. Your placement workspace will be available here."
        footer={
          <Link
            className="font-semibold text-blue-700 underline-offset-4 hover:underline"
            to="/login"
          >
            Return to login
          </Link>
        }
        title="You’re signed in"
      >
        {isAuthUser(user) ? (
          <div className="rounded-xl bg-blue-50 p-5">
            <p className="text-sm text-slate-600">Welcome</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {user.name}
            </p>
            <p className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-sm font-medium capitalize text-blue-800 ring-1 ring-blue-100">
              {user.role}
            </p>
          </div>
        ) : (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
            Sign in to see your account name and role here.
          </p>
        )}
      </AuthLayout>
    </>
  )
}

export default DashboardPlaceholder
