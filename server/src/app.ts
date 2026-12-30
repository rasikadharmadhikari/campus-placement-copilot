import express from 'express'
import pingRouter from './routes/ping.js'

const app = express()

app.use(express.json())
app.use('/api', pingRouter)

export default app
