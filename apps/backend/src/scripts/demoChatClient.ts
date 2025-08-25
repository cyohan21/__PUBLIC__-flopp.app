const BASE_URL = process.env.BASE_URL || `http://localhost:${process.env.BACKEND_PORT || 3030}`;
const USER_A = process.env.DEMO_USER_A || "user_a_id";
const USER_B = process.env.DEMO_USER_B || "user_b_id";

async function call(method: string, path: string, body?: any, userId?: string) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "x-user-id": userId || USER_A,
    },
    body: body ? JSON.stringify(body) : undefined,
  } as any);
  const text = await res.text();
  try {
    return { status: res.status, json: JSON.parse(text) };
  } catch {
    return { status: res.status, text } as any;
  }
}

async function run() {
  console.log(`Using base URL: ${BASE_URL}`);
  console.log("Creating/upserting conversation (A <-> B)...");
  let r1 = await call("POST", "/api/chat/conversations", { otherUserId: USER_B }, USER_A);
  console.log("upsert convo:", r1);
  if (r1.status !== 200) {
    console.error("Aborting: server returned non-200. Ensure the server is running with ALLOW_HEADER_AUTH=1 and Mongo is connected.");
    process.exit(1);
  }
  const conversationId = r1.json.conversation._id;

  console.log("Sending 3 messages as A -> B...");
  for (let i = 1; i <= 3; i++) {
    const r = await call("POST", "/api/chat/messages", { conversationId, text: `hello #${i}` }, USER_A);
    console.log(`message ${i}:`, r);
  }

  console.log("List conversations as A (page size 2)...");
  let list = await call("GET", `/api/chat/conversations?limit=2`, undefined, USER_A);
  console.log("convos page 1:", list);
  if (list.json.nextCursor) {
    const list2 = await call("GET", `/api/chat/conversations?limit=2&cursor=${encodeURIComponent(list.json.nextCursor)}`, undefined, USER_A);
    console.log("convos page 2:", list2);
  }

  console.log("List messages (page size 2)...");
  let msgs = await call("GET", `/api/chat/conversations/${conversationId}/messages?limit=2`, undefined, USER_A);
  console.log("messages page 1:", msgs);
  if (msgs.json.nextCursor) {
    const msgs2 = await call("GET", `/api/chat/conversations/${conversationId}/messages?limit=2&cursor=${encodeURIComponent(msgs.json.nextCursor)}`, undefined, USER_A);
    console.log("messages page 2:", msgs2);
  }

  console.log("Mark read as B...");
  const read = await call("POST", `/api/chat/conversations/${conversationId}/read`, undefined, USER_B);
  console.log("mark read:", read);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});


