import { z } from 'zod'

export const STUDENT_BRANCHES = [
  'Computer Science',
  'Information Technology',
  'Electronics and Telecommunication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence and Data Science',
  'Artificial Intelligence and Machine Learning',
] as const

const cgpaSchema = z.number().min(0, 'CGPA must be at least 0.').max(
  10,
  'CGPA must be 10 or less.',
)
const backlogsSchema = z
  .number()
  .int('Backlogs must be a whole number.')
  .min(0, 'Backlogs cannot be negative.')

const skillsSchema = z
  .array(z.string().trim().min(1, 'Skills cannot be blank.'))
  .max(20, 'Add no more than 20 skills.')
  .superRefine((skills, context) => {
    const seen = new Set<string>()
    skills.forEach((skill, index) => {
      const normalizedSkill = skill.toLowerCase()
      if (seen.has(normalizedSkill)) {
        context.addIssue({
          code: 'custom',
          message: 'Skills must not contain duplicates.',
          path: [index],
        })
      }
      seen.add(normalizedSkill)
    })
  })

const numericString = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter ${label}.`)
    .refine((value) => Number.isFinite(Number(value)), `Enter a valid ${label}.`)
    .transform(Number)

export const studentProfileSchema = z.object({
  branch: z.enum(STUDENT_BRANCHES),
  cgpa: cgpaSchema,
  backlogs: backlogsSchema,
  skills: skillsSchema,
})

export const profileFormSchema = z.object({
  branch: z.enum(STUDENT_BRANCHES, { error: 'Select your branch.' }),
  cgpa: numericString('CGPA').pipe(cgpaSchema),
  backlogs: numericString('backlog count').pipe(backlogsSchema),
  skills: skillsSchema,
})

export type StudentProfile = z.infer<typeof studentProfileSchema>
export type ProfileFormValues = {
  branch: string
  cgpa: string
  backlogs: string
  skills: string[]
}
export type ProfileFieldName = keyof ProfileFormValues
export type ProfileFieldErrors = Partial<Record<ProfileFieldName, string>>

export function getProfileFieldErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {}

  for (const issue of issues) {
    const field = issue.path[0]
    if (
      (field === 'branch' ||
        field === 'cgpa' ||
        field === 'backlogs' ||
        field === 'skills') &&
      !errors[field]
    ) {
      errors[field] = issue.message
    }
  }

  return errors
}
