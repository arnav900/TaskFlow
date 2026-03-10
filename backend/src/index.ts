import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes";
import dotenv from "dotenv";
import cors from "cors";
dotenv.config();

const app = express();
const port = 5000;

app.use(cors({ origin: "https://localhost:5173", credentials: true }));

app.use(express.json());

app.use(cookieParser());

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.json({ message: "Hello world!" });
});

app.listen(port, () => {
  console.log("Insert your success message here");
});
