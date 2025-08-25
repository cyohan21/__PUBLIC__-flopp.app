import { Router } from 'express'
import { verifyToken } from '../controllers/authController'
import { followUser, unfollowUser, respondToFollowRequest, getCounts, getMutualFollowers, listFollowRequests, listFollowers, getFollowStatus } from '../controllers/followController'
import { searchUsers } from '../controllers/friendController'

const router = Router()

router.use(verifyToken)

// User discovery (reuse friend search)
router.get('/search', searchUsers as any)

router.post('/', followUser as any)
router.delete('/', unfollowUser as any)
router.put('/requests/:requestId', respondToFollowRequest as any)
router.get('/requests', listFollowRequests as any)
router.get('/followers', listFollowers as any)
// Avoid optional params (Express 5 path-to-regexp issue on some envs)
router.get('/counts', getCounts as any)
router.get('/counts/:userId', getCounts as any)
router.get('/status/:targetUserId', getFollowStatus as any)
router.get('/mutual', getMutualFollowers as any)

export default router


