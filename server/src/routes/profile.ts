import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { STUDENT_BRANCHES, User } from '../models/User.js'

const router = Router()
const maximumSkills = 20

const profileSchema = z
  .object({
    branch: z.enum(STUDENT_BRANCHES),
    cgpa: z.number().min(0).max(10),
    backlogs: z.number().int().min(0),
    skills: z
      .array(z.string().trim().min(1))
      .max(maximumSkills)
      .superRefine((skills, context) => {
        const seen = new Set<string>()
        skills.forEach((skill, index) => {
          const normalizedSkill = skill.toLowerCase()
          if (seen.has(normalizedSkill)) {
            context.addIssue({
              code: 'custom',
              message: 'Skills must not contain duplicates',
              path: [index],
            })
          }
          seen.add(normalizedSkill)
        })
      }),
  })
  .strict()

router.use(requireAuth, requireRole('student'))

router.get('/profile', async (request, response) => {
  const userId = request.authUser?.id
  if (!userId) {
    return response.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Authentication required',
      },
    })
  }

  const user = await User.findById(userId).select('profile')
  if (!user) {
    return response.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Student account not found',
      },
    })
  }

  return response.status(200).json({ profile: user.profile ?? null })
})

router.put('/profile', async (request, response) => {
  const result = profileSchema.safeParse(request.body)
  if (!result.success) {
    const fields: Record<string, string> = {}
    for (const issue of result.error.issues) {
      if (issue.code === 'unrecognized_keys') {
        for (const key of issue.keys) {
          fields[key] = 'Unrecognized field'
        }
      } else {
        fields[issue.path.join('.')] = issue.message
      }
    }
    return response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid student profile',
        fields,
      },
    })
  }

  const userId = request.authUser?.id
  if (!userId) {
    return response.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Authentication required',
      },
    })
  }

  const user = await User.findById(userId)
  if (!user) {
    return response.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Student account not found',
      },
    })
  }

  user.profile = result.data
  await user.save()

  return response.status(200).json({ profile: user.profile })
})

export default router
