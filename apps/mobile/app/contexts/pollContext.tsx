import React, { createContext, useContext, useMemo, useState, ReactNode } from 'react'

export type PollOption = {
  id: string
  text: string
  voteCount: number
  percentage: number
  hasUserVoted: boolean
}

export type PollData = {
  question: string
  options: PollOption[]
  totalVotes: number
  allowMultipleVotes: boolean
  expiresAt?: string
  hasExpired: boolean
}

type PollContextValue = {
  getPoll: (postId: string) => PollData | undefined
  setPoll: (postId: string, poll: PollData) => void
  removePoll: (postId: string) => void
}

const PollContext = createContext<PollContextValue | undefined>(undefined)

export function PollProvider({ children }: { children: ReactNode }) {
  const [pollsByPostId, setPollsByPostId] = useState<Record<string, PollData>>({})

  const getPoll = (postId: string) => pollsByPostId[postId]

  const setPoll = (postId: string, poll: PollData) => {
    setPollsByPostId(prev => ({ ...prev, [postId]: poll }))
  }

  const removePoll = (postId: string) => {
    setPollsByPostId(prev => {
      const next = { ...prev }
      delete next[postId]
      return next
    })
  }

  const value = useMemo(() => ({ getPoll, setPoll, removePoll }), [pollsByPostId])

  return (
    <PollContext.Provider value={value}>
      {children}
    </PollContext.Provider>
  )
}

export function usePolls() {
  const ctx = useContext(PollContext)
  if (!ctx) throw new Error('usePolls must be used within PollProvider')
  return ctx
}


