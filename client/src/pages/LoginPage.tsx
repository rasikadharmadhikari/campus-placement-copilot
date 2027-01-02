import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthField from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import { AuthRequestError, submitAuth } from '../lib/authApi'
import {
  getFieldErrors,
  loginSchema,
  type AuthFieldErrors,
  type LoginInput,
} from '../lib/authSchemas'

const initialForm: LoginInput = {
  email: '',
  password: '',
}

function readSuccessMessage(state: unknown): string | null {
  if (
    typeof state === 'object' &&
    state !== null &&
    'successMessage' in state &&
    typeof state.successMessage === 'string'
  ) {
    return state.successMessage
  }
  return null
}

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState(initialForm)
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage] = useState(() =>
    readSuccessMessage(location.state),
  )

  function updateField(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.currentTarget
    if (name !== 'email' && name !== 'password') return

    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})

    const result = loginSchema.safeParse(form)
    if (!result.success) {
      setFieldErrors(getFieldErrors(result.error.issues))
      return
    }

    setIsSubmitting(true)
    try {
      const user = await submitAuth('/api/auth/login', result.data)
      navigate('/dashboard', { replace: true, state: { user } })
    } catch (error) {
      if (error instanceof AuthRequestError) {
        setFormError(error.message)
        setFieldErrors(error.fieldErrors)
      } else {
        setFormError('Unable to log in. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      description="Sign in to continue to your campus placement resources."
      footer={
        <>
          New here?{' '}
          <Link
            className="font-semibold text-blue-700 underline-offset-4 hover:underline"
            to="/register"
          >
            Create an account
          </Link>
        </>
      }
      title="Welcome back"
    >
      {successMessage && (
        <p
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          role="status"
        >
          {successMessage}
        </p>
      )}

      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        {formError && (
          <div
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
            role="alert"
          >
            {formError}
          </div>
        )}

        <AuthField
          autoComplete="email"
          error={fieldErrors.email}
          id="login-email"
          label="Email address"
          name="email"
          onChange={updateField}
          type="email"
          value={form.email}
        />
        <AuthField
          autoComplete="current-password"
          error={fieldErrors.password}
          id="login-password"
          label="Password"
          name="password"
          onChange={updateField}
          type="password"
          value={form.password}
        />
        <div className="-mt-3 text-right">
          <Link
            className="text-sm font-semibold text-blue-700 underline-offset-4 hover:underline"
            to="/forgot-password"
          >
            Forgot password?
          </Link>
        </div>

        <button
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting && (
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
            />
          )}
          {isSubmitting ? 'Signing in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default LoginPage
