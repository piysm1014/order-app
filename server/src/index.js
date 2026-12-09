import cors from 'cors'
import express from 'express'
import { config } from './config.js'

const app = express()
const port = config.port

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ message: 'COZY server is running' })
})

app.listen(port, () => {
  console.log(`Server listening on http://127.0.0.1:${port}`)
})
