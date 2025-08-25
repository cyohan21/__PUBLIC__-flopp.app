let currentConversationId: string | null = null;

export function setCurrentConversationId(id: string | null) {
  currentConversationId = id;
}

export function getCurrentConversationId(): string | null {
  return currentConversationId;
}


