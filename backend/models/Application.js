const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["Applied", "Reviewing", "Shortlisted", "Rejected"],
      default: "Applied"
    }
  },
  { timestamps: true }
);

// A student can apply only once to the same job.
applicationSchema.index(
  { job: 1, student: 1 },
  { unique: true }
);

module.exports = mongoose.model("Application", applicationSchema);