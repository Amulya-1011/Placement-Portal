
import { useEffect, useState } from "react";
import axios from "axios";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import mammoth from "mammoth/mammoth.browser";

import {
  GraduationCap,
  BriefcaseBusiness,
  LayoutDashboard,
  FileText,
  Search,
  Bookmark,
  User,
  LogOut,
  Bell,
  UploadCloud,
  Sparkles,
  Menu,
  X,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Building2,
  Target,
  PlusCircle,
  Users,
  ClipboardList,
  ShieldCheck
} from "lucide-react";

import "./App.css";

const API_URL = "http://localhost:5000/api";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.mjs",
  import.meta.url
).toString();

const APPLICATION_STATUSES = [
  "Applied",
  "Reviewing",
  "Shortlisted",
  "Rejected"
];

const studentMenu = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Upload Resume", icon: UploadCloud },
  { name: "Recommended Jobs", icon: Sparkles },
  { name: "Browse Opportunities", icon: Search },
  { name: "Saved Jobs", icon: Bookmark },
  { name: "My Applications", icon: ClipboardList },
  { name: "My Profile", icon: User }
];

const recruiterMenu = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Post Opportunity", icon: PlusCircle },
  { name: "Manage Opportunities", icon: BriefcaseBusiness },
  { name: "Candidates", icon: Users },
  { name: "Company Profile", icon: Building2 }
];

// Skills supported by the resume analyser.
const SKILL_LIST = [
  "Python",
  "Java",
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "Express",
  "HTML",
  "CSS",
  "SQL",
  "MongoDB",
  "MySQL",
  "C++",
  "C",
  "Data Structures",
  "Algorithms",
  "Machine Learning",
  "Artificial Intelligence",
  "Data Analysis",
  "Django",
  "Flask",
  "Spring Boot",
  "Git",
  "Docker",
  "Kubernetes",
  "AWS",
  "Azure",
  "Linux",
  "Jenkins",
  "REST API",
  "Figma",
  "Bootstrap",
  "Tailwind CSS",
  "PostgreSQL",
  "Firebase",
  "PHP",
  "Android",
  "Cybersecurity",
  "Excel",
  "Power BI"
];

function normalizeSkill(skill) {
  return String(skill)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function extractSkillsFromText(text) {
  const lowerText = text.toLowerCase();

  return SKILL_LIST.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const pattern = new RegExp(
      `(^|[^a-z0-9])${escaped.toLowerCase()}($|[^a-z0-9])`,
      "i"
    );

    return pattern.test(lowerText);
  });
}

function calculateMatch(resumeSkills, requiredSkills) {
  if (!resumeSkills.length || !requiredSkills.length) {
    return null;
  }

  const studentSkills = new Set(
    resumeSkills.map(normalizeSkill)
  );

  const required = [
    ...new Set(requiredSkills.map(normalizeSkill))
  ];

  const matchedCount = required.filter((skill) =>
    studentSkills.has(skill)
  ).length;

  return Math.round((matchedCount / required.length) * 100);
}

async function readResumeFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith(".pdf")) {
    const pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer)
    }).promise;

    let extractedText = "";

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      extractedText +=
        content.items.map((item) => item.str).join(" ") + " ";
    }

    return extractedText;
  }

  if (fileName.endsWith(".docx")) {
    const result = await mammoth.extractRawText({
      arrayBuffer
    });

    return result.value;
  }

  throw new Error("Please upload a PDF or DOCX resume.");
}

function readStoredArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("placementUser") || "null"
      );
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(
    () => localStorage.getItem("placementToken") || ""
  );

  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [activePage, setActivePage] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [resume, setResume] = useState(null);
  const [resumeParsing, setResumeParsing] = useState(false);

  const [resumeSkills, setResumeSkills] = useState(() =>
    readStoredArray("placementResumeSkills")
  );

  const [savedJobs, setSavedJobs] = useState(() =>
    readStoredArray("placementSavedJobs")
  );

  const [appliedJobs, setAppliedJobs] = useState([]);

  const [searchText, setSearchText] = useState("");
  const [jobType, setJobType] = useState("All");

  const [jobs, setJobs] = useState([]);
  const [jobsRefresh, setJobsRefresh] = useState(0);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobsError, setJobsError] = useState("");

  // MongoDB application states.
  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [applicationsError, setApplicationsError] = useState("");
  const [applicationMessage, setApplicationMessage] = useState("");
  const [updatingApplicationId, setUpdatingApplicationId] = useState("");

  const isStudent = user?.role === "student";
  const menu = isStudent ? studentMenu : recruiterMenu;

  // Keep student resume and saved-job data in browser storage.
  useEffect(() => {
    localStorage.setItem(
      "placementResumeSkills",
      JSON.stringify(resumeSkills)
    );
  }, [resumeSkills]);

  useEffect(() => {
    localStorage.setItem(
      "placementSavedJobs",
      JSON.stringify(savedJobs)
    );
  }, [savedJobs]);

  // Fetch all published opportunities from MongoDB.
  useEffect(() => {
    let cancelled = false;

    const loadJobs = async () => {
      setJobsLoading(true);
      setJobsError("");

      try {
        const response = await axios.get(`${API_URL}/jobs`);

        const formattedJobs = (
          response.data.jobs || []
        ).map((job) => ({
          ...job,
          id: job._id,
          match: null,
          stipend: job.stipend || "Not specified",
          skills: Array.isArray(job.skills)
            ? job.skills
            : [],
          recruiter: job.recruiter || null
        }));

        if (!cancelled) {
          setJobs(formattedJobs);
        }
      } catch (error) {
        if (!cancelled) {
          setJobsError(
            error.response?.data?.message ||
              "Unable to load opportunities. Please check your backend."
          );
        }
      } finally {
        if (!cancelled) {
          setJobsLoading(false);
        }
      }
    };

    loadJobs();

    return () => {
      cancelled = true;
    };
  }, [jobsRefresh]);

  // Load the logged-in user's applications from MongoDB.
  // Students load their applications after login.
  // Recruiters load candidates when they open the Candidates page.
  useEffect(() => {
    if (!token || !user) return;

    const shouldLoad =
      user.role === "student" ||
      (user.role === "recruiter" && activePage === "Candidates");

    if (!shouldLoad) return;

    let cancelled = false;

    const loadApplications = async () => {
      setApplicationsLoading(true);
      setApplicationsError("");

      try {
        const endpoint =
          user.role === "student"
            ? "/applications/my"
            : "/applications/recruiter";

        const response = await axios.get(
          `${API_URL}${endpoint}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!cancelled) {
          const loadedApplications =
            response.data.applications || [];

          setApplications(loadedApplications);

          if (user.role === "student") {
            setAppliedJobs(
              loadedApplications
                .map((application) => application.job?._id)
                .filter(Boolean)
                .map(String)
            );
          }
        }
      } catch (error) {
        if (!cancelled) {
          setApplicationsError(
            error.response?.data?.message ||
              "Unable to load applications."
          );
        }
      } finally {
        if (!cancelled) {
          setApplicationsLoading(false);
        }
      }
    };

    loadApplications();

    return () => {
      cancelled = true;
    };
  }, [activePage, token, user]);

  // Login and registration.
  const handleAuth = async (event) => {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "register" : "login";

      const payload = isRegister
        ? {
            name: name.trim(),
            email: email.trim(),
            password,
            role
          }
        : {
            email: email.trim(),
            password
          };

      const response = await axios.post(
        `${API_URL}/auth/${endpoint}`,
        payload
      );

      if (isRegister) {
        setMessage(
          "Account created successfully! Please sign in."
        );

        setIsRegister(false);
        setPassword("");
      } else {
        const loggedInUser = response.data.user;

        if (!response.data.token || !loggedInUser) {
          throw new Error(
            "Invalid login response from server."
          );
        }

        localStorage.setItem(
          "placementUser",
          JSON.stringify(loggedInUser)
        );

        localStorage.setItem(
          "placementToken",
          response.data.token
        );

        setToken(response.data.token);
        setUser(loggedInUser);
        setActivePage("Overview");
        setMessage("");

        setResumeSkills([]);
        setResume(null);
        setSavedJobs([]);
        setAppliedJobs([]);
        setApplications([]);
        setApplicationMessage("");
        setApplicationsError("");
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to connect to the server. Please check your backend."
      );
    } finally {
      setLoading(false);
    }
  };

  // Logout.
  const logout = () => {
    localStorage.removeItem("placementUser");
    localStorage.removeItem("placementToken");
    localStorage.removeItem("placementResumeSkills");
    localStorage.removeItem("placementSavedJobs");
    localStorage.removeItem("placementAppliedJobs");

    setUser(null);
    setToken("");
    setActivePage("Overview");
    setMessage("");

    setResume(null);
    setResumeSkills([]);
    setSavedJobs([]);
    setAppliedJobs([]);
    setApplications([]);
    setApplicationsError("");
    setApplicationMessage("");
  };

  // Save and unsave opportunities.
  const toggleSave = (jobId) => {
    setSavedJobs((previous) =>
      previous.includes(jobId)
        ? previous.filter((id) => id !== jobId)
        : [...previous, jobId]
    );
  };

  // Submit an application to MongoDB.
  const applyJob = async (jobId) => {
    if (!token) {
      setApplicationMessage("Please login first.");
      return;
    }

    if (appliedJobs.includes(String(jobId))) {
      return;
    }

    setApplicationMessage("");

    try {
      const response = await axios.post(
        `${API_URL}/applications`,
        { jobId },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const newApplication = response.data.application;

      setApplications((previous) => [
        newApplication,
        ...previous
      ]);

      setAppliedJobs((previous) => [
        ...previous,
        String(jobId)
      ]);

      setApplicationMessage(
        "Application submitted successfully!"
      );
    } catch (error) {
      setApplicationMessage(
        error.response?.data?.message ||
          "Unable to submit application."
      );
    }
  };

  // Update application status from the recruiter dashboard.
  const updateApplicationStatus = async (
    applicationId,
    newStatus
  ) => {
    if (!token) return;

    setUpdatingApplicationId(applicationId);
    setApplicationsError("");

    try {
      const response = await axios.patch(
        `${API_URL}/applications/${applicationId}/status`,
        { status: newStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setApplications((previous) =>
        previous.map((application) =>
          application._id === applicationId
            ? {
                ...application,
                status: response.data.application.status
              }
            : application
        )
      );
    } catch (error) {
      setApplicationsError(
        error.response?.data?.message ||
          "Unable to update application status."
      );
    } finally {
      setUpdatingApplicationId("");
    }
  };

  // Calculate match percentage for all jobs.
  const jobsWithMatch = jobs.map((job) => ({
    ...job,
    match: calculateMatch(resumeSkills, job.skills)
  }));

  // Search and filter.
  const filteredJobs = jobsWithMatch.filter((job) => {
    const searchContent = [
      job.title,
      job.company,
      job.location,
      ...(job.skills || [])
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchContent.includes(
      searchText.toLowerCase()
    );

    const matchesType =
      jobType === "All" || job.type === jobType;

    return matchesSearch && matchesType;
  });

  // Highest matching jobs first.
  const recommendedJobs = [...filteredJobs]
    .filter(
      (job) => job.match !== null && job.match > 0
    )
    .sort((a, b) => b.match - a.match);

  // Authentication screen.
  if (!user) {
    return (
      <div className="auth-layout">
        <section className="visual-panel">
          <div className="brand light-brand">
            <div className="brand-icon">
              <GraduationCap size={25} />
            </div>
            PlacementPro
          </div>

          <div className="visual-content">
            <span className="eyebrow">
              SMARTER CAREER. BETTER FUTURE.
            </span>

            <h1>
              Your skills deserve the right opportunity.
            </h1>

            <p>
              Upload your resume, discover relevant internships
              and jobs, and take the next step in your career.
            </p>

            <div className="visual-points">
              <div>
                <ShieldCheck />
                Secure user accounts
              </div>

              <div>
                <FileText />
                Resume-based career discovery
              </div>

              <div>
                <Sparkles />
                Smart opportunity matching
              </div>
            </div>
          </div>

          <p className="panel-footer">
            A smarter way to get placed.
          </p>
        </section>

        <section className="form-panel">
          <div className="auth-card">
            <div className="mobile-brand">
              <GraduationCap /> PlacementPro
            </div>

            <span className="eyebrow">
              WELCOME TO PLACEMENTPRO
            </span>

            <h2>
              {isRegister
                ? "Create your account"
                : "Welcome back"}
            </h2>

            <p className="subtitle">
              {isRegister
                ? "Join the platform and start your career journey."
                : "Sign in to continue to your dashboard."}
            </p>

            <div className="role-switch">
              <button
                type="button"
                className={
                  role === "student" ? "selected" : ""
                }
                onClick={() => setRole("student")}
              >
                <GraduationCap size={18} />
                Student
              </button>

              <button
                type="button"
                className={
                  role === "recruiter" ? "selected" : ""
                }
                onClick={() => setRole("recruiter")}
              >
                <BriefcaseBusiness size={18} />
                Recruiter
              </button>
            </div>

            <form onSubmit={handleAuth}>
              {isRegister && (
                <label>
                  Full name

                  <div className="input-wrap">
                    <User size={18} />

                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                      required
                    />
                  </div>
                </label>
              )}

              <label>
                Email address

                <div className="input-wrap">
                  <User size={18} />

                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    required
                  />
                </div>
              </label>

              <label>
                Password

                <div className="input-wrap">
                  <ShieldCheck size={18} />

                  <input
                    type="password"
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    required
                  />
                </div>
              </label>

              {message && (
                <div className="message" role="alert">
                  {message}
                </div>
              )}

              <button
                className="submit-button"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isRegister
                    ? "Create account"
                    : "Sign in"}

                <ArrowRight size={18} />
              </button>
            </form>

            <p className="toggle-auth">
              {isRegister
                ? "Already have an account?"
                : "New to PlacementPro?"}

              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setMessage("");
                }}
              >
                {isRegister ? "Sign in" : "Create account"}
              </button>
            </p>

            <p className="security-note">
              <ShieldCheck size={15} />
              Your career journey starts with one step.
            </p>
          </div>
        </section>
      </div>
    );
  }

  // Main dashboard.
  return (
    <div className="app-shell">
      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="sidebar-brand">
          <div className="brand-icon">
            <GraduationCap size={24} />
          </div>

          <span>PlacementPro</span>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X />
          </button>
        </div>

        <div className="profile-mini">
          <div className="avatar">
            {user.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav className="side-nav">
          {menu.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={
                  activePage === item.name ? "active" : ""
                }
                onClick={() => {
                  setActivePage(item.name);
                  setSidebarOpen(false);
                  setMessage("");
                  setApplicationMessage("");
                }}
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button onClick={logout}>
            <LogOut size={19} />
            Sign out
          </button>

          <p>PlacementPro © 2026</p>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu />
            </button>

            <div>
              <h3>{activePage}</h3>
              <span>PlacementPro / {activePage}</span>
            </div>
          </div>

          <div className="topbar-right">
            <button
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </button>

            <div className="avatar small-avatar">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
          </div>
        </header>

        <div className="page-content">
          {isStudent
            ? renderStudentPage()
            : renderRecruiterPage()}
        </div>
      </main>
    </div>
  );

  // STUDENT SECTION.
  function renderStudentPage() {
    // Resume upload.
    if (activePage === "Upload Resume") {
      return (
        <section className="page-section">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                YOUR CAREER PROFILE
              </span>

              <h1>Upload your resume</h1>

              <p>
                Upload your resume to identify your skills
                and discover matching opportunities.
              </p>
            </div>
          </div>

          <div className="upload-card">
            <div className="upload-icon">
              <UploadCloud size={36} />
            </div>

            <h2>Upload your resume</h2>

            <p>
              Select a PDF or DOCX document.
              Maximum file size: 5 MB.
            </p>

            <label className="upload-button">
              <UploadCloud size={18} />

              {resumeParsing
                ? "Analysing resume..."
                : "Choose resume"}

              <input
                type="file"
                accept=".pdf,.docx"
                hidden
                disabled={resumeParsing}
                onChange={async (event) => {
                  const file = event.target.files?.[0];

                  if (!file) return;

                  if (file.size > 5 * 1024 * 1024) {
                    setResume(null);
                    setResumeSkills([]);

                    setMessage(
                      "Resume must be smaller than 5 MB."
                    );

                    event.target.value = "";
                    return;
                  }

                  try {
                    setResumeParsing(true);
                    setMessage("");

                    const extractedText =
                      await readResumeFile(file);

                    const detectedSkills =
                      extractSkillsFromText(extractedText);

                    setResume(file);
                    setResumeSkills(detectedSkills);

                    if (detectedSkills.length === 0) {
                      setMessage(
                        "Resume read successfully, but no supported skills were detected. Check that the resume contains selectable text."
                      );
                    } else {
                      setMessage(
                        `Resume analysed successfully! ${detectedSkills.length} skills detected.`
                      );
                    }
                  } catch (error) {
                    setResume(null);
                    setResumeSkills([]);

                    setMessage(
                      error.message ||
                        "Unable to analyse your resume."
                    );
                  } finally {
                    setResumeParsing(false);
                    event.target.value = "";
                  }
                }}
              />
            </label>

            {resume && (
              <div className="resume-selected">
                <FileText />

                <div>
                  <strong>{resume.name}</strong>

                  <span>
                    {(resume.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>

                <CheckCircle2 color="green" />
              </div>
            )}

            {message && (
              <div className="message" role="alert">
                {message}
              </div>
            )}

            {resumeParsing && (
              <p className="upload-note">
                Reading resume and identifying skills...
              </p>
            )}

            {resumeSkills.length > 0 && (
              <div className="resume-skills">
                <h3>Skills detected from your resume</h3>

                <div className="job-tags">
                  {resumeSkills.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>

                <p className="upload-note">
                  These skills are used to calculate your
                  opportunity match percentages.
                </p>
              </div>
            )}
          </div>
        </section>
      );
    }

    // Recommended jobs and browse opportunities.
    if (
      activePage === "Recommended Jobs" ||
      activePage === "Browse Opportunities"
    ) {
      const isRecommended =
        activePage === "Recommended Jobs";

      const displayedJobs = isRecommended
        ? recommendedJobs
        : filteredJobs;

      return (
        <section className="page-section">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                CAREER OPPORTUNITIES
              </span>

              <h1>
                {isRecommended
                  ? "Recommended for you"
                  : "Explore opportunities"}
              </h1>

              <p>
                {isRecommended
                  ? resumeSkills.length > 0
                    ? "Jobs ranked according to the skills detected in your resume."
                    : "Upload your resume to calculate job matching percentages."
                  : "Explore all jobs and internships published by recruiters."}
              </p>
            </div>
          </div>

          <div className="job-filters">
            <div className="search-box">
              <Search size={18} />

              <input
                placeholder="Search jobs, companies or skills..."
                value={searchText}
                onChange={(event) =>
                  setSearchText(event.target.value)
                }
              />
            </div>

            <select
              value={jobType}
              onChange={(event) =>
                setJobType(event.target.value)
              }
            >
              <option value="All">All opportunities</option>
              <option value="Internship">Internship</option>
              <option value="Full-time">Full-time</option>
            </select>
          </div>

          {applicationMessage && (
            <div className="message" role="alert">
              {applicationMessage}
            </div>
          )}

          {jobsLoading && (
            <div className="empty-state">
              Loading opportunities...
            </div>
          )}

          {jobsError && (
            <div className="message" role="alert">
              {jobsError}
            </div>
          )}

          {!jobsLoading && !jobsError && (
            <>
              {isRecommended && resumeSkills.length === 0 && (
                <div className="empty-state">
                  <h3>Upload your resume first</h3>

                  <p>
                    Your resume skills are required to calculate
                    job matching percentages.
                  </p>

                  <button
                    className="apply-button"
                    onClick={() =>
                      setActivePage("Upload Resume")
                    }
                  >
                    Upload Resume
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}

              <div className="job-list">
                {displayedJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    saved={savedJobs.includes(job.id)}
                    applied={appliedJobs.includes(String(job.id))}
                    onSave={() => toggleSave(job.id)}
                    onApply={() => applyJob(job.id)}
                  />
                ))}

                {isRecommended &&
                  resumeSkills.length > 0 &&
                  recommendedJobs.length === 0 && (
                    <div className="empty-state">
                      No matching skills were found in the
                      currently published opportunities.
                      Try browsing all opportunities.
                    </div>
                  )}

                {!isRecommended &&
                  filteredJobs.length === 0 && (
                    <div className="empty-state">
                      No published opportunities match
                      your search.
                    </div>
                  )}
              </div>
            </>
          )}
        </section>
      );
    }

    // Saved jobs.
    if (activePage === "Saved Jobs") {
      const savedJobList = jobsWithMatch.filter((job) =>
        savedJobs.includes(job.id)
      );

      return (
        <section className="page-section">
          <div className="page-heading">
            <h1>Saved opportunities</h1>
            <p>Your bookmarked jobs and internships.</p>
          </div>

          {applicationMessage && (
            <div className="message" role="alert">
              {applicationMessage}
            </div>
          )}

          <div className="job-list">
            {savedJobList.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                saved
                applied={appliedJobs.includes(String(job.id))}
                onSave={() => toggleSave(job.id)}
                onApply={() => applyJob(job.id)}
              />
            ))}

            {savedJobList.length === 0 && (
              <div className="empty-state">
                You haven't saved any opportunities yet.
              </div>
            )}
          </div>
        </section>
      );
    }

    // My applications page.
    if (activePage === "My Applications") {
      return (
        <section className="page-section">
          <div className="page-heading">
            <h1>My applications</h1>
            <p>
              Track the opportunities you have applied for.
            </p>
          </div>

          {applicationsLoading && (
            <div className="empty-state">
              Loading your applications...
            </div>
          )}

          {applicationsError && (
            <div className="message" role="alert">
              {applicationsError}
            </div>
          )}

          {!applicationsLoading && !applicationsError && (
            <div className="job-list">
              {applications.map((application) => {
                const job = application.job;

                if (!job) return null;

                return (
                  <article
                    className="job-card"
                    key={application._id}
                  >
                    <div className="job-top">
                      <div className="company-icon">
                        <Building2 />
                      </div>

                      <div className="job-info">
                        <h3>{job.title}</h3>

                        <p>
                          {job.company} · {job.location}
                        </p>
                      </div>

                      <span className="match-badge">
                        {application.status}
                      </span>
                    </div>

                    <div className="job-bottom">
                      <div>
                        <strong>{job.type}</strong>
                        <span>
                          Applied on{" "}
                          {new Date(
                            application.createdAt
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}

              {applications.length === 0 && (
                <div className="empty-state">
                  You haven't applied to any jobs yet.
                  Browse opportunities to get started.
                </div>
              )}
            </div>
          )}
        </section>
      );
    }

    // Student profile.
    if (activePage === "My Profile") {
      return (
        <section className="page-section">
          <div className="page-heading">
            <h1>My profile</h1>
            <p>Your account details and detected skills.</p>
          </div>

          <div className="profile-card">
            <div className="avatar large-avatar">
              {user.name?.charAt(0)?.toUpperCase()}
            </div>

            <h2>{user.name}</h2>
            <p>{user.email}</p>

            <span className="role-pill">Student</span>

            <h3>Resume skills</h3>

            {resumeSkills.length > 0 ? (
              <div className="job-tags">
                {resumeSkills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            ) : (
              <p className="upload-note">
                Upload your resume to add your skills.
              </p>
            )}
          </div>
        </section>
      );
    }

    // Student overview.
    return (
      <section className="page-section">
        <div className="welcome-banner">
          <div>
            <span className="eyebrow">
              STUDENT WORKSPACE
            </span>

            <h1>Hello, {user.name}!</h1>

            <p>
              Build your career profile and discover
              opportunities that match your skills.
            </p>
          </div>

          <div className="banner-icon">
            <GraduationCap size={55} />
          </div>
        </div>

        <div className="stats-grid">
          <StatCard
            icon={FileText}
            label="Resume"
            value={
              resume || resumeSkills.length > 0
                ? "Uploaded"
                : "Not uploaded"
            }
          />

          <StatCard
            icon={Bookmark}
            label="Saved jobs"
            value={savedJobs.length}
          />

          <StatCard
            icon={ClipboardList}
            label="Applications"
            value={applications.length}
          />

          <StatCard
            icon={Target}
            label="Detected skills"
            value={resumeSkills.length}
          />
        </div>

        <div className="section-title">
          <div>
            <h2>Latest opportunities</h2>
            <p>
              Recently published jobs and internships.
            </p>
          </div>

          <button
            className="text-button"
            onClick={() =>
              setActivePage("Browse Opportunities")
            }
          >
            View all
            <ArrowRight size={16} />
          </button>
        </div>

        {jobsLoading && (
          <div className="empty-state">
            Loading opportunities...
          </div>
        )}

        {jobsError && (
          <div className="message" role="alert">
            {jobsError}
          </div>
        )}

        {!jobsLoading && !jobsError && (
          <div className="job-list">
            {jobsWithMatch.slice(0, 3).map((job) => (
              <JobCard
                key={job.id}
                job={job}
                saved={savedJobs.includes(job.id)}
                applied={appliedJobs.includes(String(job.id))}
                onSave={() => toggleSave(job.id)}
                onApply={() => applyJob(job.id)}
              />
            ))}

            {jobs.length === 0 && (
              <div className="empty-state">
                No opportunities have been published yet.
                Please check again later.
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  // RECRUITER SECTION.
  function renderRecruiterPage() {
    const currentRecruiterId = String(
      user._id || user.id || ""
    );

    const myJobs = jobs.filter((job) => {
      const recruiterId =
        job.recruiter?._id || job.recruiter;

      return (
        recruiterId &&
        String(recruiterId) === currentRecruiterId
      );
    });

    const shortlistedCount = applications.filter(
      (application) => application.status === "Shortlisted"
    ).length;

    // Post opportunity page.
    if (activePage === "Post Opportunity") {
      return (
        <section className="page-section">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                RECRUITER WORKSPACE
              </span>

              <h1>Post an opportunity</h1>

              <p>
                Publish a job or internship for students.
              </p>
            </div>
          </div>

          <PostOpportunity
            token={token}
            onPublished={() => {
              setJobsRefresh((previous) => previous + 1);
            }}
          />
        </section>
      );
    }

    // Manage opportunities page.
    if (activePage === "Manage Opportunities") {
      return (
        <section className="page-section">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                RECRUITMENT MANAGEMENT
              </span>

              <h1>Manage opportunities</h1>

              <p>
                View opportunities published by your account.
              </p>
            </div>

            <button
              className="apply-button"
              onClick={() => setActivePage("Post Opportunity")}
            >
              <PlusCircle size={17} />
              Post opportunity
            </button>
          </div>

          {jobsLoading && (
            <div className="empty-state">
              Loading your opportunities...
            </div>
          )}

          {jobsError && (
            <div className="message" role="alert">
              {jobsError}
            </div>
          )}

          {!jobsLoading && !jobsError && (
            <div className="job-list">
              {myJobs.map((job) => (
                <article className="job-card" key={job.id}>
                  <div className="job-top">
                    <div className="company-icon">
                      <Building2 />
                    </div>

                    <div className="job-info">
                      <h3>{job.title}</h3>

                      <p>
                        {job.company} · {job.location}
                      </p>
                    </div>

                    <span className="match-badge">
                      {job.status || "Published"}
                    </span>
                  </div>

                  <div className="job-tags">
                    {job.skills.map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </div>

                  <div className="job-bottom">
                    <div>
                      <strong>{job.type}</strong>
                      <span>
                        {new Date(
                          job.createdAt
                        ).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </article>
              ))}

              {myJobs.length === 0 && (
                <div className="empty-state">
                  You haven't published any opportunities yet.
                </div>
              )}
            </div>
          )}
        </section>
      );
    }

    // Candidates page.
    if (activePage === "Candidates") {
      return (
        <section className="page-section">
          <div className="page-heading">
            <h1>Candidates</h1>

            <p>
              Review students who have applied to your opportunities.
            </p>
          </div>

          {applicationsLoading && (
            <div className="empty-state">
              Loading candidates...
            </div>
          )}

          {applicationsError && (
            <div className="message" role="alert">
              {applicationsError}
            </div>
          )}

          {!applicationsLoading && !applicationsError && (
            <div className="job-list">
              {applications.map((application) => (
                <article
                  className="job-card"
                  key={application._id}
                >
                  <div className="job-top">
                    <div className="company-icon">
                      <User />
                    </div>

                    <div className="job-info">
                      <h3>
                        {application.student?.name || "Student"}
                      </h3>

                      <p>
                        {application.student?.email || "Email unavailable"}
                      </p>
                    </div>

                    <span className="match-badge">
                      {application.status}
                    </span>
                  </div>

                  <div className="candidate-job-info">
                    <strong>
                      Applied for:{" "}
                      {application.job?.title || "Opportunity"}
                    </strong>

                    <p>
                      {application.job?.company || ""}
                      {application.job?.location
                        ? ` · ${application.job.location}`
                        : ""}
                    </p>

                    <p>
                      Applied on:{" "}
                      {new Date(
                        application.createdAt
                      ).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="job-bottom">
                    <div>
                      <strong>Application status</strong>

                      <span>
                        Update the candidate's progress.
                      </span>
                    </div>

                    <select
                      value={application.status}
                      disabled={
                        updatingApplicationId === application._id
                      }
                      onChange={(event) =>
                        updateApplicationStatus(
                          application._id,
                          event.target.value
                        )
                      }
                    >
                      {APPLICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  {updatingApplicationId === application._id && (
                    <p className="upload-note">
                      Updating application status...
                    </p>
                  )}
                </article>
              ))}

              {applications.length === 0 && (
                <div className="empty-state">
                  No students have applied to your opportunities yet.
                  Applications will appear here when students apply.
                </div>
              )}
            </div>
          )}
        </section>
      );
    }

    // Company profile.
    if (activePage === "Company Profile") {
      return (
        <section className="page-section">
          <div className="page-heading">
            <h1>Company profile</h1>
            <p>Your recruiter account information.</p>
          </div>

          <div className="profile-card">
            <Building2 size={35} />

            <h2>{user.name}</h2>
            <p>{user.email}</p>

            <span className="role-pill">Recruiter</span>
          </div>
        </section>
      );
    }

    // Recruiter overview.
    return (
      <section className="page-section">
        <div className="welcome-banner">
          <div>
            <span className="eyebrow">
              RECRUITER WORKSPACE
            </span>

            <h1>Welcome, {user.name}!</h1>

            <p>
              Manage opportunities and discover suitable candidates.
            </p>
          </div>

          <div className="banner-icon">
            <BriefcaseBusiness size={55} />
          </div>
        </div>

        <div className="stats-grid">
          <StatCard
            icon={BriefcaseBusiness}
            label="Published jobs"
            value={myJobs.length}
          />

          <StatCard
            icon={Users}
            label="Candidates"
            value={applications.length}
          />

          <StatCard
            icon={ClipboardList}
            label="Applications"
            value={applications.length}
          />

          <StatCard
            icon={TrendingUp}
            label="Shortlisted"
            value={shortlistedCount}
          />
        </div>

        <div className="section-title">
          <div>
            <h2>Recruitment workspace</h2>

            <p>
              Create and manage your job opportunities.
            </p>
          </div>
        </div>

        <button
          className="apply-button"
          onClick={() =>
            setActivePage("Post Opportunity")
          }
        >
          <PlusCircle size={17} />
          Post an opportunity
        </button>

        <div className="section-title">
          <div>
            <h2>Your recent opportunities</h2>
            <p>Your latest published jobs.</p>
          </div>

          <button
            className="text-button"
            onClick={() =>
              setActivePage("Manage Opportunities")
            }
          >
            Manage all
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="job-list">
          {myJobs.slice(0, 3).map((job) => (
            <article className="job-card" key={job.id}>
              <h3>{job.title}</h3>

              <p>
                {job.company} · {job.location}
              </p>

              <span className="match-badge">
                {job.status || "Published"}
              </span>
            </article>
          ))}

          {myJobs.length === 0 && (
            <div className="empty-state">
              No opportunities published yet.
            </div>
          )}
        </div>
      </section>
    );
  }
}

// REUSABLE STAT CARD.
function StatCard({ icon: Icon, label, value }) {
  return (
    <article className="stat-card">
      <div className="stat-icon">
        <Icon size={21} />
      </div>

      <span>{label}</span>
      <h2>{value}</h2>
    </article>
  );
}

// REUSABLE JOB CARD.
function JobCard({
  job,
  saved,
  applied,
  onSave,
  onApply
}) {
  return (
    <article className="job-card">
      <div className="job-top">
        <div className="company-icon">
          <Building2 />
        </div>

        <div className="job-info">
          <h3>{job.title}</h3>

          <p>
            {job.company} · {job.location}
          </p>
        </div>

        <span className="match-badge">
          {job.match === null
            ? "Upload resume"
            : `${job.match}% match`}
        </span>
      </div>

      <div className="job-tags">
        {job.skills.map((skill, index) => (
          <span key={`${skill}-${index}`}>
            {skill}
          </span>
        ))}
      </div>

      {job.description && (
        <p className="job-description">
          {job.description}
        </p>
      )}

      <div className="job-bottom">
        <div>
          <strong>{job.stipend}</strong>
          <span>{job.type}</span>
        </div>

        <div className="job-actions">
          <button
            className="save-button"
            onClick={onSave}
            aria-label={
              saved ? "Remove saved job" : "Save job"
            }
          >
            <Bookmark
              size={17}
              fill={saved ? "currentColor" : "none"}
            />
          </button>

          <button
            className="apply-button"
            disabled={applied}
            onClick={onApply}
          >
            {applied ? "Applied" : "Apply now"}
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

// RECRUITER POST OPPORTUNITY FORM.
function PostOpportunity({ token, onPublished }) {
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("Internship");
  const [skills, setSkills] = useState("");
  const [description, setDescription] = useState("");

  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (!token) {
      setMessage(
        "Please log in again before publishing."
      );
      return;
    }

    const skillList = skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (skillList.length === 0) {
      setMessage(
        "Please enter at least one required skill."
      );
      return;
    }

    try {
      setSubmitting(true);

      const response = await axios.post(
        `${API_URL}/jobs`,
        {
          title: title.trim(),
          company: company.trim(),
          location: location.trim(),
          type,
          skills: skillList,
          description: description.trim()
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(
        response.data.message ||
          "Opportunity published successfully!"
      );

      setTitle("");
      setCompany("");
      setLocation("");
      setType("Internship");
      setSkills("");
      setDescription("");

      onPublished();
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Unable to publish opportunity. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-card">
      <h2>Create an opportunity</h2>

      <p>
        Add details about the job or internship.
      </p>

      <form onSubmit={handleSubmit}>
        <label>
          Job title

          <input
            required
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            placeholder="e.g. Software Developer Intern"
          />
        </label>

        <label>
          Company name

          <input
            required
            value={company}
            onChange={(event) =>
              setCompany(event.target.value)
            }
            placeholder="Company name"
          />
        </label>

        <label>
          Location

          <input
            required
            value={location}
            onChange={(event) =>
              setLocation(event.target.value)
            }
            placeholder="e.g. Bengaluru / Remote"
          />
        </label>

        <label>
          Opportunity type

          <select
            value={type}
            onChange={(event) =>
              setType(event.target.value)
            }
          >
            <option value="Internship">Internship</option>
            <option value="Full-time">Full-time</option>
          </select>
        </label>

        <label>
          Required skills

          <input
            required
            value={skills}
            onChange={(event) =>
              setSkills(event.target.value)
            }
            placeholder="React, JavaScript, SQL"
          />
        </label>

        <label>
          Job description

          <textarea
            required
            rows="4"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            placeholder="Describe the opportunity..."
          />
        </label>

        <button
          className="apply-button"
          type="submit"
          disabled={submitting}
        >
          {submitting
            ? "Publishing..."
            : "Publish opportunity"}

          <ArrowRight size={16} />
        </button>

        {message && (
          <div className="message" role="alert">
            {message}
          </div>
        )}
      </form>
    </div>
  );
}

export default App;
