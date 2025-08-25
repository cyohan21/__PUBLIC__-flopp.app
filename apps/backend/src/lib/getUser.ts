import { auth } from "../utils/auth"
import prisma from "../lib/prisma";

// Get user from request headers (for route handlers)
export default async function getUser(req: any, res: any): Promise<any> {
    const session = await auth.api.getSession({
        headers: req.headers // passes request headers containing session
      });
      
      if (!session?.user) {
        return res.status(401).json({ error: 'Unauthorized', message: 'No valid session found in request headers.' });
      }
      const userId = session.user.id;

      const user = await prisma.user.findUnique({
        where: {
          id: userId
        }
      });
      if (!user) {
        res.status(400).json({ error: 'User not found' });
        return null;
      }
      return user;
}

// Get user by ID (for internal use)
export async function getUserById(userId: string): Promise<any> {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: userId
      }
    });
    return user;
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    return null;
  }
}