require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const authRoutes = require("./Routes/AuthRoute");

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
  const clientBuild = path.join(__dirname, "..", "client", "build");
  app.use(express.static(clientBuild));
  // Any other GET (e.g. /login, /signup on refresh) gets the React app.
  app.get("*", (_req, res) => res.sendFile(path.join(clientBuild, "index.html")));
}

const PORT = process.env.PORT || 4000;
mongoose.connect(process.env.MONGO_URL)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
