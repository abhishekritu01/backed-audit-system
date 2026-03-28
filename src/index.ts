// import express from "express";
// import cors from "cors";
// import authRouter from "./routes/auth";
// import profileRouter from "./routes/profile";

// const app = express();
// const PORT = process.env.PORT || 4000;

// app.use(cors({ origin: process.env.FRONTEND_URL }));
// app.use(express.json());

// app.get("/api/health", (_req, res) => {
//   res.json({ status: "ok", timestamp: new Date().toISOString() });
// });

// app.use("/api/auth", authRouter);
// app.use("/api/profile", profileRouter);

// app.listen(PORT, () => {
//   console.log(`==============Audit System API running on ${PORT}===================`);
// });






import express from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import profileRouter from "./routes/profile";

const app = express();
const PORT = process.env.PORT || 4000;

// Proper CORS for your frontend
app.use(
  cors({
    origin: process.env.FRONTEND_URL, // allow only your frontend
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true, // if you need cookies/auth
  })
);

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/profile", profileRouter);

app.listen(PORT, () => {
  console.log(`==============Audit System API running on ${PORT}===================`);
});
