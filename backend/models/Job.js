const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    company: {
      type: String,
      required: true,
      trim: true
    },
    location: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ["Internship", "Full-time"],
      required: true
    },
    skills: {
      type: [String],
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["Published", "Closed"],
      default: "Published"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Job", jobSchema);