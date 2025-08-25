import dotenv from "dotenv";
import app from "./app";
import { connectMongo } from "./config/mongo";

dotenv.config();

const PORT = process.env.BACKEND_PORT || 3030;

async function start() {
  await connectMongo();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});