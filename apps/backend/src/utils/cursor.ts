export function makeCursor(doc: { createdAt: Date; _id: string } | { lastMessageAt: Date; _id: string }) {
  const createdAt = (doc as any).createdAt ?? (doc as any).lastMessageAt;
  return Buffer.from(
    JSON.stringify({
      c: new Date(createdAt).toISOString(),
      i: doc._id,
    })
  ).toString("base64");
}

export function parseCursor(token?: string): null | { createdAt: Date; _id: string } {
  if (!token) return null;
  const { c, i } = JSON.parse(Buffer.from(token, "base64").toString());
  return { createdAt: new Date(c), _id: i };
}


