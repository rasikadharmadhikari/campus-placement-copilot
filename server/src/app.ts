import express from 'express'
import authRouter from './routes/auth.js'
import pingRouter from './routes/ping.js'

const app = express()

app.use(express.json())
app.use('/api/auth', authRouter)
app.use('/api', pingRouter)

export default app
