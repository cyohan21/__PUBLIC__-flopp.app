import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export const createReport = async (req: Request, res: Response) => {
  try {
    const { type, description } = req.body as { type?: string; description?: string }
    console.log('[createReport] incoming', { type, descriptionLen: description?.length || 0 })
    if (!type || typeof type !== 'string') {
      console.log('[createReport] missing type')
      return res.status(400).json({ error: 'Type is required' })
    }
    if (type.toLowerCase() === 'other' && (!description || description.trim().length === 0)) {
      console.log('[createReport] other requires description')
      return res.status(400).json({ error: 'Description is required when type is Other' })
    }
    const report = await prisma.report.create({
      data: {
        type,
        description: (description || '').trim(),
      }
    })
    console.log('[createReport] created', { id: report.id })
    return res.status(201).json({ success: true, id: report.id })
  } catch (e) {
    console.error('[createReport] error', e)
    return res.status(500).json({ error: 'Failed to create report' })
  }
}


