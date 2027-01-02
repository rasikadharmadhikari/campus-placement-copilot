import { z } from 'zod'
import {
  studentProfileSchema,
  type StudentProfile,
} from './profileSchemas'

const profileResponseSchema = z.object({
  profile: studentProfileSchema.nullable(),
})

const savedProfileResponseSchema = z.object({
  profile: studentProfileSchema,
})

export class ProfileRequestError extends Error {
  readonly status: number | undefined
  readonly fieldErrors: Record<string, string>

  constructor(
    message: string,
    status?: number,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message)
    this.name = 'ProfileRequestError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readServerError(payload: unknown, status: number): ProfileRequestError {
  if (isRecord(payload) && isRecord(payload.error)) {
    const serverError = payload.error
    const fields: Record<string, string> = {}
    if (isRecord(serverError.fields)) {
      for (const [field, message] of Object.entries(serverError.fields)) {
        if (typeof message === 'string') fields[field] = message
      }
    }
    if (typeof serverError.message === 'string') {
      return new ProfileRequestError(serverError.message, status, fields)
    }
  }

  return new ProfileRequestError(
    status >= 500
      ? 'The service is temporarily unavailable. Please try again later.'
      : 'We could not complete your request. Please try again.',
    status,
  )
}

async function sendProfileRequest(
  method: 'GET' | 'PUT',
  profile?: StudentProfile,
): Promise<unknown> {
  let response: Response
  try {
    response = await fetch('/api/profile', {
      method,
      credentials: 'include',
      ...(profile
        ? {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profile),
          }
        : {}),
    })
  } catch {
    throw new ProfileRequestError(
      'Unable to reach the server. Check your connection and try again.',
    )
  }

  const payload: unknown = await response.json().catch(() => undefined)
  if (!response.ok) throw readServerError(payload, response.status)
  return payload
}

export async function loadStudentProfile(): Promise<StudentProfile | null> {
  const payload = await sendProfileRequest('GET')
  const result = profileResponseSchema.safeParse(payload)
  if (!result.success) {
    throw new ProfileRequestError(
      'The server returned an unexpected profile response.',
    )
  }
  return result.data.profile
}

export async function saveStudentProfile(
  profile: StudentProfile,
): Promise<StudentProfile> {
  const payload = await sendProfileRequest('PUT', profile)
  const result = savedProfileResponseSchema.safeParse(payload)
  if (!result.success) {
    throw new ProfileRequestError(
      'The server returned an unexpected profile response.',
    )
  }
  return result.data.profile
}
