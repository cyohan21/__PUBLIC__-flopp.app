import express from "express";
import cors from "cors";
import dotenv from "dotenv"
import { errorHandler } from "./middleware/errorHandler";
import authRoutes from "./routes/authRoutes";
import chatRoutes from "./routes/chatRoutes";
import chatRequestRoutes from "./routes/chatRequestRoutes";
import friendRoutes from "./routes/friendRoutes";
import postRoutes from "./routes/postRoutes";
import bookmarkRoutes from "./routes/bookmarkRoutes";
import feedbackRoutes from "./routes/feedbackRoutes";
import followRoutes from "./routes/followRoutes";
import reportRoutes from "./routes/reportRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import userRoutes from "./routes/userRoutes";

dotenv.config()

const app = express();

app.use(cors({
    origin: "*", // accept all origins (dev)
    credentials: true // Allows cookies/auth headers to be passed on between ports.
}));
// app.all("/api/auth/{*any}", toNodeHandler(auth));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Custom authentication routes
app.use("/api/auth", authRoutes);

// Chat routes (MongoDB)
app.use("/api/chat", chatRoutes);

// Chat request routes (MongoDB)
app.use("/api/chat-requests", chatRequestRoutes);

// Friends routes (Prisma)
app.use("/api/friends", friendRoutes);

// Post routes (MongoDB)
app.use("/api/posts", postRoutes);

// Bookmark routes (MongoDB)
app.use("/api", bookmarkRoutes);

// Feedback routes (Prisma)
app.use("/api/feedback", feedbackRoutes);

// Follow routes (Prisma)
app.use("/api/follows", followRoutes);

// Reports (Prisma)
app.use("/api/reports", reportRoutes);

// Notification routes
app.use("/api/notifications", notificationRoutes);

// User routes
app.use("/api/user", userRoutes);

app.use(errorHandler)

export default app;