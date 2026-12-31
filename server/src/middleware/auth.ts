import { Types } from 'mongoose'
import jwt from 'jsonwebtoken'
import type { RequestHandler } from 'express'
import { env } from '../config/env.js'
import { User, type UserRole } from '../models/User.js'

export type AuthenticatedUser = {
  id: string
  name: string
  email: string
  role: UserRole
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser
    }
  }
}

function sendUnauthenticated(response: Parameters<RequestHandler>[1]) {
  return response.status(401).json({
    error: {
      code: 'UNAUTHENTICATED',
      message: 'Authentication required',
    },
  })
}

export const requireAuth: RequestHandler = async (request, response, next) => {
  const token: unknown = request.cookies?.placement_token
  if (typeof token !== 'string') {
    sendUnauthenticated(response)
    return
  }

  let subject: string
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    })
    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      !Types.ObjectId.isValid(payload.sub)
    ) {
      sendUnauthenticated(response)
      return
    }
    subject = payload.sub
  } catch {
    sendUnauthenticated(response)
    return
  }

  const user = await User.findById(subject)
  if (!user) {
    sendUnauthenticated(response)
    return
  }

  request.authUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }
  next()
}

export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (request, response, next) => {
    if (!request.authUser) {
      sendUnauthenticated(response)
      return
    }

    if (!allowedRoles.includes(request.authUser.role)) {
      response.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions',
        },
      })
      return
    }

    next()
  }
}
