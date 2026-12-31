import bcrypt from 'bcrypt'
import rateLimit from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import { Router, type Request } from 'express'
import { z } from 'zod'
import { env } from '../config/env.js'
import { User, type UserRole } from '../models/User.js'

const router = Router()
const cookieName = 'placement_token'
const tokenLifetime = '15m'
const cookieLifetimeMs = 15 * 60 * 1000
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.NODE_ENV === 'production',
  path: '/',
}

const registrationSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8),
})

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
})

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_request, response) =>
    response.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many login attempts. Please try again later.',
      },
    }),
})

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  )
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'student' || value === 'admin'
}

function readToken(request: Request) {
  const token: unknown = request.cookies?.[cookieName]
  if (typeof token !== 'string') return null

  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    })
    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      !isUserRole(payload.role)
    ) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

function safeUser(user: {
  id: string
  name: string
  email: string
  role: UserRole
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }
}

router.post('/register', async (request, response) => {
  const result = registrationSchema.safeParse(request.body)

  if (!result.success) {
    const fields = Object.fromEntries(
      result.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
    )
    return response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid registration input',
        fields,
      },
    })
  }

  try {
    const { password, ...userInput } = result.data
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({
      ...userInput,
      passwordHash,
      role: 'student',
    })

    return response.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return response.status(409).json({
        error: {
          code: 'DUPLICATE_EMAIL',
          message: 'An account with this email already exists',
        },
      })
    }

    const errorType = error instanceof Error ? error.name : 'UnknownError'
    console.error(`Registration failed (${errorType})`)
    return response.status(500).json({
      error: {
        code: 'REGISTRATION_FAILED',
        message: 'Unable to register account',
      },
    })
  }
})

router.post('/login', loginRateLimit, async (request, response) => {
  const result = loginSchema.safeParse(request.body)

  if (!result.success) {
    const fields = Object.fromEntries(
      result.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
    )
    return response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid login input',
        fields,
      },
    })
  }

  try {
    const { email, password } = result.data
    const user = await User.findOne({ email }).select('+passwordHash')
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      })
    }

    const token = jwt.sign(
      { role: user.role },
      env.JWT_SECRET,
      {
        algorithm: 'HS256',
        subject: user.id,
        expiresIn: tokenLifetime,
      },
    )
    response.cookie(cookieName, token, {
      ...cookieOptions,
      maxAge: cookieLifetimeMs,
    })
    return response.status(200).json({ user: safeUser(user) })
  } catch (error) {
    const errorType = error instanceof Error ? error.name : 'UnknownError'
    console.error(`Login failed (${errorType})`)
    return response.status(503).json({
      error: {
        code: 'AUTH_UNAVAILABLE',
        message: 'Unable to authenticate at this time',
      },
    })
  }
})

router.post('/logout', (request, response) => {
  if (!readToken(request)) {
    return response.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Authentication required',
      },
    })
  }

  response.clearCookie(cookieName, cookieOptions)
  return response.status(204).end()
})

router.get('/me', async (request, response) => {
  const payload = readToken(request)
  if (!payload) {
    return response.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Authentication required',
      },
    })
  }

  try {
    const user = await User.findById(payload.sub)
    if (!user) {
      return response.status(401).json({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication required',
        },
      })
    }
    return response.status(200).json(safeUser(user))
  } catch (error) {
    const errorType = error instanceof Error ? error.name : 'UnknownError'
    console.error(`Current user lookup failed (${errorType})`)
    return response.status(503).json({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Unable to retrieve the current user',
      },
    })
  }
})

export default router
