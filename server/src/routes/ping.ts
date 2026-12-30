import { Router } from 'express'
import { isDatabaseConnected } from '../database.js'

const router = Router()

router.get('/health', (_request, response) => {
  const databaseConnected = isDatabaseConnected()
  response.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'error',
    server: 'ok',
    database: databaseConnected ? 'connected' : 'disconnected',
  })
})

router.get('/ping', (_request, response) => {
  response.json({ status: 'ok' })
})

export default router
