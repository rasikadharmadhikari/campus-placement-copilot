import express from 'express'
import cookieParser from 'cookie-parser'
import authRouter from './routes/auth.js'
import pingRouter from './routes/ping.js'
import adminRouter from './routes/admin.js'
import profileRouter from './routes/profile.js'
import { errorHandler, notFoundHandler } from './middleware/errors.js'

const app = express()

app.use(express.json())
app.use(cookieParser())
app.use('/api/auth', authRouter)
app.use('/api', pingRouter)
app.use('/api/admin', adminRouter)
app.use('/api', profileRouter)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
