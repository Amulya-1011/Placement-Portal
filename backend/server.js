
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// Database connection
connectDB();

// Home route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Placement Portal API is running!"
  });
});

// DevOps health-check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "UP",
    application: "Placement Portal",
    timestamp: new Date()
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
