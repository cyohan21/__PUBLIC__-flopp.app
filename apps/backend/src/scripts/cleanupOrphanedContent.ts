import prisma from "../lib/prisma";
import { connectMongo, disconnectMongo } from "../config/mongo";
import { Post } from "../models/post";
import { Bookmark } from "../models/bookmark";

async function main() {
  try {
    await connectMongo();

    const users = await prisma.user.findMany({ select: { id: true } });
    const userIdSet = new Set(users.map(u => u.id));

    // Find orphan posts (whose user no longer exists in Prisma)
    const allPosts = await Post.find({}, { _id: 1, userId: 1 }).lean().exec();
    const orphanPosts = allPosts.filter(p => !userIdSet.has((p as any).userId));
    const orphanPostIds = orphanPosts.map(p => String((p as any)._id));

    console.log(`Found ${orphanPostIds.length} orphan posts to delete`);

    if (orphanPostIds.length > 0) {
      // Delete bookmarks that reference orphan posts
      const bmResult = await Bookmark.deleteMany({ postId: { $in: orphanPostIds } } as any);
      // Delete orphan posts
      const postResult = await Post.deleteMany({ _id: { $in: orphanPostIds } } as any);
      console.log(`Deleted ${postResult.deletedCount || 0} posts and ${bmResult.deletedCount || 0} bookmarks`);
    }

    console.log("Cleanup complete.");
  } catch (err) {
    console.error("Cleanup failed:", err);
    process.exitCode = 1;
  } finally {
    await disconnectMongo();
    await prisma.$disconnect();
  }
}

main();


