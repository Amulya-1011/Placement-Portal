const express = require("express");
const jwt = require("jsonwebtoken");
const Job = require("../models/Job");

const router = express.Router();

// Verify login token
const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Please login first"
      });
    }

    const token = authHeader.split(" ")[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

// Recruiter-only access
const recruiterOnly = (req, res, next) => {
  if (req.user.role !== "recruiter") {
    return res.status(403).json({
      success: false,
      message: "Only recruiters can publish opportunities"
    });
  }

  next();
};

// Publish a job
router.post("/", verifyToken, recruiterOnly, async (req, res) => {
  try {
    const {
      title,
      company,
      location,
      type,
      skills,
      description
    } = req.body;

    if (
      !title ||
      !company ||
      !location ||
      !type ||
      !skills ||
      !description
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields"
      });
    }

    const skillList = Array.isArray(skills)
      ? skills
      : skills.split(",").map(skill => skill.trim()).filter(Boolean);

    if (!skillList.length) {
      return res.status(400).json({
        success: false,
        message: "Please enter at least one required skill"
      });
    }

    const job = await Job.create({
      title,
      company,
      location,
      type,
      skills: skillList,
      description,
      recruiter: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Opportunity published successfully",
      job
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get published jobs for students
router.get("/", async (req, res) => {
  try {
    const jobs = await Job.find({ status: "Published" })
      .populate("recruiter", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: jobs.length,
      jobs
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;