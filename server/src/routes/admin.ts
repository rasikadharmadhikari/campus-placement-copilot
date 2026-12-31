import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/ping', requireAuth, requireRole('admin'), (_request, response) => {
  response.status(200).json({ status: 'ok' })
})

export default router
