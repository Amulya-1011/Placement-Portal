const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const jobRoutes = require("./routes/jobRoutes");
const applicationRoutes = require("./routes/applicationRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);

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