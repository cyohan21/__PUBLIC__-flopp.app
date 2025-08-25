import { Request, Response } from 'express'
import prisma from '../lib/prisma'

export const createFeedback = async (req: Request, res: Response) => {
  try {
    const { title, description } = req.body || {}
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'Title is required' })
    }
    const feedback = await prisma.feedback.create({ data: { title: title.trim(), description: description?.trim() || null } })
    return res.status(201).json({ success: true, feedback })
  } catch (err: any) {
    console.error('createFeedback error', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export const listFeedback = async (_req: Request, res: Response) => {
  try {
    const items = await prisma.feedback.findMany({ orderBy: [{ votes: 'desc' }, { createdAt: 'desc' }] })
    return res.json({ success: true, feedback: items })
  } catch (err: any) {
    console.error('listFeedback error', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

export const setVote = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { value } = req.body || {}
    if (!id) return res.status(400).json({ error: 'Missing id' })
    if (value !== 1 && value !== -1 && value !== 0) return res.status(400).json({ error: 'Invalid vote value' })
    // Without per-user table, adjust counters directly
    let data: any = {}
    if (value === 1) {
      data = { upvotes: { increment: 1 }, votes: { increment: 1 } }
    } else if (value === -1) {
      data = { downvotes: { increment: 1 }, votes: { decrement: 1 } }
    } else {
      // value === 0 (no-op since we don't track per-user history)
      data = {}
    }
    const updated = await prisma.feedback.update({ where: { id }, data })
    return res.json({ success: true, feedback: updated })
  } catch (err: any) {
    console.error('setVote error', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}


