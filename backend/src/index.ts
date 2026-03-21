import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes";
import projectRoutes from "./routes/project.routes";
import boardRoutes from "./routes/board.routes";
import dotenv from "dotenv";
import cors from "cors";
import issueRoutes from "./routes/issue.routes";
import commentRoutes from "./routes/comment.routes";
import notificationRoutes from "./routes/notification.routes";
import userRoutes from "./routes/user.routes";

dotenv.config();

const app = express();
const port = 5000;

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ limit: '5mb', extended: true }));

app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/issues/:issueId/comments", commentRoutes);

app.get("/", (req, res) => {
  res.json({ message: "Hello world!" });
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
