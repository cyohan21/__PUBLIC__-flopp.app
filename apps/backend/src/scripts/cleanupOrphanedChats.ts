import 'dotenv/config'
import prisma from '../lib/prisma'
import mongoose from 'mongoose'
import Conversation from '../models/convo'
import Message from '../models/message'

async function main() {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URL || process.env.DATABASE_URL || ''
    if (!mongoUri) {
      console.error('Missing MONGODB_URI for Mongo connection')
      process.exit(1)
    }

    console.log('Connecting to Mongo...')
    await mongoose.connect(mongoUri as any)
    console.log('Mongo connected')

    console.log('Fetching active user IDs from Postgres...')
    const users = await prisma.user.findMany({ select: { id: true } })
    const activeUserIds = new Set(users.map(u => u.id))
    console.log(`Active users: ${activeUserIds.size}`)

    // 1) Remove conversations where any participant no longer exists
    console.log('Finding orphaned conversations...')
    const orphanedConvos = await Conversation.find({}).lean()
    const convoIdsToDelete: string[] = []
    for (const c of orphanedConvos as any[]) {
      const members: string[] = c.memberIds || []
      if (members.length !== 2 || members.some(id => !activeUserIds.has(id))) {
        convoIdsToDelete.push(c._id.toString())
      }
    }

    if (convoIdsToDelete.length) {
      console.log(`Deleting ${convoIdsToDelete.length} orphaned conversations...`)
      await Promise.all([
        Conversation.deleteMany({ _id: { $in: convoIdsToDelete } } as any),
        Message.deleteMany({ conversationId: { $in: convoIdsToDelete } } as any),
      ])
    } else {
      console.log('No orphaned conversations found')
    }

    // 2) Remove messages sent by deleted users (in surviving conversations)
    console.log('Deleting messages from deleted users...')
    const result = await Message.deleteMany({ senderId: { $nin: Array.from(activeUserIds) } } as any)
    console.log(`Deleted ${result.deletedCount ?? 0} messages from deleted users`)

    console.log('Done')
    process.exit(0)
  } catch (err) {
    console.error(err)
    process.exit(1)
  } finally {
    await mongoose.disconnect()
    await prisma.$disconnect()
  }
}

main()


