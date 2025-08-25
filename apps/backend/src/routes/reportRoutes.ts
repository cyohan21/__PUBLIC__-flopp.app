import { Router } from 'express'
import { createReport } from '../controllers/reportController'

const router = Router()

router.post('/', createReport as any)

export default router


