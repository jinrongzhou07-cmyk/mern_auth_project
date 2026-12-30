import "dotenv/config";
import path from "path";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRoutes from "./Routes/AuthRoute";

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  methods: ["GET", "POST"],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/", authRoutes);

// In production, serve the built React app from the same origin as the API,
// so the auth cookie stays first-party and no CORS setup is needed.
if (process.env.NODE_ENV === "production") {
  // Compiled to server/dist/index.js, so go up two levels to reach client/build.
  const clientBuild = path.join(__dirname, "..", "..", "client", "build");
  app.use(express.static(clientBuild));
  // Any other GET (e.g. /login, /signup on refresh) gets the React app.
  app.get("*", (_req, res) => res.sendFile(path.join(clientBuild, "index.html")));
}

const PORT = process.env.PORT || 4000;
mongoose.connect(process.env.MONGO_URL as string)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
  })
  .catch((error: Error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
