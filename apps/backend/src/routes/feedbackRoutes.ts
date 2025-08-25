import { Router } from 'express'
import { createFeedback, listFeedback, setVote } from '../controllers/feedbackController'
import { requireAuth } from '../middleware/authMiddleware'

const router = Router()

// Public read
router.get('/', listFeedback as any)

// Authenticated create
router.post('/', requireAuth, createFeedback as any)

// Set vote: value: 1 (upvote), -1 (downvote), 0 (remove vote) — one vote per user enforced
router.post('/:id/vote', requireAuth, setVote as any)

export default router


