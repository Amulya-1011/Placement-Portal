
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Placement Portal API is running!"
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "UP",
    application: "Placement Portal",
    timestamp: new Date()
  });
});

module.exports = app;
