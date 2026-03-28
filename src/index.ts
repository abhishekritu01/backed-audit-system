import express from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import profileRouter from "./routes/profile";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/profile", profileRouter);

app.listen(PORT, () => {
  console.log(`✅ Audit System API running on http://localhost:${PORT}`);
});
