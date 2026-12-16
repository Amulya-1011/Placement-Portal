const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const Application = require("../models/Application");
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

// Only students can apply or view their own applications
const studentOnly = (req, res, next) => {
  if (req.user.role !== "student") {
    return res.status(403).json({
      success: false,
      message: "Only students can access this feature"
    });
  }

  next();
};

// Only recruiters can view and manage their applicants
const recruiterOnly = (req, res, next) => {
  if (req.user.role !== "recruiter") {
    return res.status(403).json({
      success: false,
      message: "Only recruiters can access candidates"
    });
  }

  next();
};

// STUDENT: Apply for a job
router.post("/", verifyToken, studentOnly, async (req, res) => {
  try {
    const { jobId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID"
      });
    }

    const job = await Job.findOne({
      _id: jobId,
      status: "Published"
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "This opportunity is no longer available"
      });
    }

    const existingApplication = await Application.findOne({
      job: jobId,
      student: req.user.id
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this opportunity"
      });
    }

    const application = await Application.create({
      job: jobId,
      student: req.user.id
    });

    const populatedApplication = await Application.findById(application._id)
      .populate("job")
      .populate("student", "name email");

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      application: populatedApplication
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this opportunity"
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// STUDENT: View their own applications
router.get("/my", verifyToken, studentOnly, async (req, res) => {
  try {
    const applications = await Application.find({
      student: req.user.id
    })
      .populate("job")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// RECRUITER: View applicants for their own jobs
router.get("/recruiter", verifyToken, recruiterOnly, async (req, res) => {
  try {
    const myJobs = await Job.find({
      recruiter: req.user.id
    }).select("_id");

    const jobIds = myJobs.map(job => job._id);

    const applications = await Application.find({
      job: { $in: jobIds }
    })
      .populate("student", "name email")
      .populate("job", "title company location type")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// RECRUITER: Update an applicant's status
router.patch("/:id/status", verifyToken, recruiterOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = [
      "Applied",
      "Reviewing",
      "Shortlisted",
      "Rejected"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status"
      });
    }

    const application = await Application.findById(req.params.id)
      .populate("job");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found"
      });
    }

    // Make sure this job belongs to the logged-in recruiter
    if (application.job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot update applications for another recruiter's job"
      });
    }

    application.status = status;
    await application.save();

    return res.status(200).json({
      success: true,
      message: "Application status updated",
      application
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;