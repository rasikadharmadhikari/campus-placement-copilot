import {
  useEffect,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import StudentNavigation from '../components/StudentNavigation'
import type { AuthUser } from '../lib/authApi'
import {
  loadStudentProfile,
  ProfileRequestError,
  saveStudentProfile,
} from '../lib/profileApi'
import {
  getProfileFieldErrors,
  profileFormSchema,
  STUDENT_BRANCHES,
  type ProfileFieldErrors,
  type ProfileFormValues,
  type StudentProfile,
} from '../lib/profileSchemas'

const initialForm: ProfileFormValues = {
  branch: '',
  cgpa: '',
  backlogs: '',
  skills: [],
}

type ProfilePageProps = {
  user: AuthUser
}

function toFormValues(profile: StudentProfile | null): ProfileFormValues {
  if (!profile) return initialForm
  return {
    branch: profile.branch,
    cgpa: String(profile.cgpa),
    backlogs: String(profile.backlogs),
    skills: profile.skills,
  }
}

function ProfilePage({ user }: ProfilePageProps) {
  const navigate = useNavigate()
  const [form, setForm] = useState<ProfileFormValues>(initialForm)
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  )
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({})
  const [skillInput, setSkillInput] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    async function loadProfile() {
      try {
        const profile = await loadStudentProfile()
        if (!active) return
        setForm(toFormValues(profile))
        setLoadState('ready')
      } catch (loadError) {
        if (!active) return
        if (
          loadError instanceof ProfileRequestError &&
          loadError.status === 401
        ) {
          navigate('/login', { replace: true })
          return
        }
        if (
          loadError instanceof ProfileRequestError &&
          loadError.status === 403
        ) {
          navigate('/dashboard', { replace: true })
          return
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load your profile. Please try again.',
        )
        setLoadState('error')
      }
    }

    void loadProfile()
    return () => {
      active = false
    }
  }, [attempt, navigate])

  function updateField(field: 'branch' | 'cgpa' | 'backlogs', value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
    setError(null)
    setSuccess(null)
  }

  function addSkill() {
    const skill = skillInput.trim()
    setSkillInput('')
    setError(null)
    setSuccess(null)
    setFieldErrors((current) => ({ ...current, skills: undefined }))
    if (!skill) {
      setFieldErrors((current) => ({
        ...current,
        skills: 'Enter a skill before adding it.',
      }))
      return
    }
    if (form.skills.some((existing) => existing.toLowerCase() === skill.toLowerCase())) {
      setFieldErrors((current) => ({
        ...current,
        skills: 'Skills must not contain duplicates.',
      }))
      return
    }
    if (form.skills.length >= 20) {
      setFieldErrors((current) => ({
        ...current,
        skills: 'Add no more than 20 skills.',
      }))
      return
    }
    setForm((current) => ({ ...current, skills: [...current.skills, skill] }))
  }

  function handleSkillKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      addSkill()
    }
  }

  function removeSkill(skillToRemove: string) {
    setForm((current) => ({
      ...current,
      skills: current.skills.filter((skill) => skill !== skillToRemove),
    }))
    setFieldErrors((current) => ({ ...current, skills: undefined }))
    setError(null)
    setSuccess(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setFieldErrors({})

    const result = profileFormSchema.safeParse(form)
    if (!result.success) {
      setFieldErrors(getProfileFieldErrors(result.error.issues))
      return
    }

    setIsSaving(true)
    try {
      const savedProfile = await saveStudentProfile(result.data)
      setForm(toFormValues(savedProfile))
      setSuccess('Your profile has been saved.')
    } catch (saveError) {
      if (saveError instanceof ProfileRequestError && saveError.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      if (saveError instanceof ProfileRequestError && saveError.status === 403) {
        navigate('/dashboard', { replace: true })
        return
      }
      if (saveError instanceof ProfileRequestError) {
        const serverFieldErrors: ProfileFieldErrors = {}
        for (const field of ['branch', 'cgpa', 'backlogs', 'skills'] as const) {
          const message = saveError.fieldErrors[field]
          if (message) serverFieldErrors[field] = message
        }
        setFieldErrors(serverFieldErrors)
      }
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to save your profile. Please try again.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  if (loadState === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-700">
        <p aria-live="polite" role="status">
          Loading your profile…
        </p>
      </main>
    )
  }

  if (loadState === 'error') {
    return (
      <main className="min-h-screen bg-slate-50">
        <StudentNavigation currentPage="profile" />
        <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Your student profile
          </h1>
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5">
            <p className="text-sm leading-6 text-red-800" role="alert">
              {error}
            </p>
            <button
              className="mt-4 min-h-11 rounded-lg bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              onClick={() => {
                setError(null)
                setLoadState('loading')
                setAttempt((current) => current + 1)
              }}
              type="button"
            >
              Try again
            </button>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <StudentNavigation currentPage="profile" />
      <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <header className="mb-7">
          <p className="text-sm font-semibold text-blue-700">
            Campus Placement Copilot
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Your student profile
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Keep your academic details and skills up to date.
          </p>
          <dl className="mt-5 grid gap-3 rounded-xl bg-slate-100 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium text-slate-600">Name</dt>
              <dd className="mt-1 font-semibold text-slate-900">{user.name}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Email</dt>
              <dd className="mt-1 font-semibold text-slate-900">{user.email}</dd>
            </div>
          </dl>
        </header>

        <form
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
          noValidate
          onSubmit={handleSubmit}
        >
          {error && (
            <div
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
              role="alert"
            >
              {error}
            </div>
          )}
          {success && (
            <p
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              role="status"
            >
              {success}
            </p>
          )}

          <div>
            <label
              className="block text-sm font-semibold text-slate-800"
              htmlFor="profile-branch"
            >
              Branch
            </label>
            <select
              aria-describedby={fieldErrors.branch ? 'profile-branch-error' : undefined}
              aria-invalid={Boolean(fieldErrors.branch)}
              className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              id="profile-branch"
              onChange={(event) => updateField('branch', event.currentTarget.value)}
              value={form.branch}
            >
              <option value="">Select your branch</option>
              {STUDENT_BRANCHES.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
            {fieldErrors.branch && (
              <p className="mt-1 text-sm text-red-700" id="profile-branch-error">
                {fieldErrors.branch}
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                className="block text-sm font-semibold text-slate-800"
                htmlFor="profile-cgpa"
              >
                CGPA
              </label>
              <input
                aria-describedby={fieldErrors.cgpa ? 'profile-cgpa-error' : undefined}
                aria-invalid={Boolean(fieldErrors.cgpa)}
                className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-3 text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                id="profile-cgpa"
                max="10"
                min="0"
                onChange={(event) => updateField('cgpa', event.currentTarget.value)}
                placeholder="e.g. 8.2"
                step="any"
                type="number"
                value={form.cgpa}
              />
              {fieldErrors.cgpa && (
                <p className="mt-1 text-sm text-red-700" id="profile-cgpa-error">
                  {fieldErrors.cgpa}
                </p>
              )}
            </div>

            <div>
              <label
                className="block text-sm font-semibold text-slate-800"
                htmlFor="profile-backlogs"
              >
                Backlogs
              </label>
              <input
                aria-describedby={fieldErrors.backlogs ? 'profile-backlogs-error' : undefined}
                aria-invalid={Boolean(fieldErrors.backlogs)}
                className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-3 text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                id="profile-backlogs"
                min="0"
                onChange={(event) => updateField('backlogs', event.currentTarget.value)}
                placeholder="e.g. 0"
                step="1"
                type="number"
                value={form.backlogs}
              />
              {fieldErrors.backlogs && (
                <p
                  className="mt-1 text-sm text-red-700"
                  id="profile-backlogs-error"
                >
                  {fieldErrors.backlogs}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              className="block text-sm font-semibold text-slate-800"
              htmlFor="profile-skill-input"
            >
              Skills
            </label>
            <p className="mt-1 text-sm text-slate-600">
              Add up to 20 skills. Duplicate skills are not allowed.
            </p>
            <div className="mt-2 flex gap-2">
              <input
                aria-describedby={fieldErrors.skills ? 'profile-skills-error' : undefined}
                aria-invalid={Boolean(fieldErrors.skills)}
                className="min-h-12 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                id="profile-skill-input"
                onChange={(event) => setSkillInput(event.currentTarget.value)}
                onKeyDown={handleSkillKeyDown}
                placeholder="e.g. JavaScript"
                value={skillInput}
              />
              <button
                className="min-h-12 rounded-lg border border-blue-700 px-4 font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                onClick={addSkill}
                type="button"
              >
                Add
              </button>
            </div>
            {fieldErrors.skills && (
              <p className="mt-1 text-sm text-red-700" id="profile-skills-error">
                {fieldErrors.skills}
              </p>
            )}
            <ul aria-label="Added skills" className="mt-3 flex flex-wrap gap-2">
              {form.skills.map((skill) => (
                <li
                  className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-900"
                  key={skill}
                >
                  {skill}
                  <button
                    aria-label={`Remove ${skill}`}
                    className="rounded-full text-blue-800 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    onClick={() => removeSkill(skill)}
                    type="button"
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Link
              className="min-h-11 rounded-lg px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              to="/dashboard"
            >
              Back to dashboard
            </Link>
            <button
              className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
              disabled={isSaving}
              type="submit"
            >
              {isSaving && (
                <span
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              )}
              {isSaving ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}

export default ProfilePage
