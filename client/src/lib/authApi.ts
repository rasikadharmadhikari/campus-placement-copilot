import { z } from 'zod'
import type {
  AuthFieldErrors,
  AuthFieldName,
  LoginInput,
  RegistrationInput,
} from './authSchemas'

const authResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string().email(),
    role: z.enum(['student', 'admin']),
  }),
})

export type AuthUser = z.infer<typeof authResponseSchema>['user']

export class AuthRequestError extends Error {
  readonly fieldErrors: AuthFieldErrors

  constructor(
    message: string,
    fieldErrors: AuthFieldErrors = {},
  ) {
    super(message)
    this.name = 'AuthRequestError'
    this.fieldErrors = fieldErrors
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readServerFieldErrors(payload: unknown): AuthFieldErrors {
  if (!isRecord(payload) || !isRecord(payload.error)) return {}
  const fields = payload.error.fields
  if (!isRecord(fields)) return {}

  const result: AuthFieldErrors = {}
  const fieldNames: AuthFieldName[] = ['name', 'email', 'password']
  for (const field of fieldNames) {
    if (typeof fields[field] === 'string') result[field] = fields[field]
  }
  return result
}

function getHttpErrorMessage(status: number): string {
  if (status === 400) {
    return 'Some details are invalid. Correct the highlighted fields and try again.'
  }
  if (status === 401) {
    return 'The email or password is incorrect. Check your details and try again.'
  }
  if (status === 409) {
    return 'An account with this email already exists. Try logging in instead.'
  }
  if (status === 429) {
    return 'Too many attempts. Please wait a little while before trying again.'
  }
  if (status >= 500) {
    return 'The service is temporarily unavailable. Please try again later.'
  }
  return 'We could not complete your request. Please try again.'
}

export async function submitAuth(
  url: '/api/auth/register',
  input: RegistrationInput,
): Promise<AuthUser>
export async function submitAuth(
  url: '/api/auth/login',
  input: LoginInput,
): Promise<AuthUser>
export async function submitAuth(
  url: '/api/auth/register' | '/api/auth/login',
  input: RegistrationInput | LoginInput,
): Promise<AuthUser> {
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    })
  } catch {
    throw new AuthRequestError(
      'Unable to reach the server. Check your connection and try again.',
    )
  }

  const payload: unknown = await response.json().catch(() => undefined)
  if (!response.ok) {
    throw new AuthRequestError(
      getHttpErrorMessage(response.status),
      response.status === 400 ? readServerFieldErrors(payload) : {},
    )
  }

  const result = authResponseSchema.safeParse(payload)
  if (!result.success) {
    throw new AuthRequestError(
      'The server returned an unexpected response. Please try again.',
    )
  }
  return result.data.user
}
