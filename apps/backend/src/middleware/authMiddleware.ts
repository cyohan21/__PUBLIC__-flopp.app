import { RequestHandler } from "express"
import jwt from "jsonwebtoken"
 
export const requireAuth: RequestHandler = async (req, res, next) => {
    try {
        // Dev-only header bypass for testing/demo scripts
        const headerUserId = (req.headers["x-user-id"] || req.headers["x-test-user-id"]) as string | undefined
        if (process.env.ALLOW_HEADER_AUTH === "1" && headerUserId) {
            ;(req as any).user = { id: headerUserId }
            return next()
        }

        // Extract JWT token from Authorization header
        const authHeader = req.headers.authorization
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            const error = new Error("Unauthorized");
            (error as any).status = 401
            return next(error)
        }

        const token = authHeader.substring(7) // Remove 'Bearer ' prefix
        const jwtSecret = process.env.JWT_SECRET
        
        if (!jwtSecret) {
            const error = new Error("Server configuration error");
            (error as any).status = 500
            return next(error)
        }
        
        // Verify JWT token
        const decoded = jwt.verify(token, jwtSecret) as { userId: string }
        
        if (!decoded.userId) {
            const error = new Error("Invalid token");
            (error as any).status = 401
            return next(error)
        }

        // Set user on request object
        ;(req as any).user = { id: decoded.userId }
        next();
    }
    catch (err) {
        const error = new Error("Invalid session");
        (error as any).status = 401
        return next(error)
    }
}
