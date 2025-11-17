// const express = require("express");
// const cors = require("cors");
// const helmet = require("helmet");
// const morgan = require("morgan");
// const path = require("path");
// const { connectToPostgreSQL } = require("./config/database");
// const { errorHandler } = require("./utils/errorHandler");

// // Import routes
// const authRoutes = require("./routes/authRoutes");
// const geminiRoutes = require("./routes/geminiRoutes");
// const resumeRoutes = require("./routes/resumeRoutes");

// // Dynamic Routes (legacy)
// const dynamicResumeTemplateRoutes = require("./routes/dynamicRoutes/dynamicResumeRoutes");
// const resumeTemplate1Routes = require("./routes/resumeTemplateRoutes/resumeTemplate1Route");

// const app = express();
// const PORT = process.env.PORT || 5000;

// // Middleware
// app.use(helmet({ contentSecurityPolicy: false }));
// app.use(express.json({ limit: "50mb" }));
// app.use(express.urlencoded({ extended: true, limit: "50mb" }));
// app.use(morgan("dev"));
// app.use(
//   cors({
//     origin: [
//       "http://localhost:5173", // for local dev
//       "https://resume-builder-ai30.vercel.app", // your live frontend
//     ],
//     credentials: true,
//   })
// );
// // Serve static files from the React app
// app.use(express.static(path.join(__dirname, "public")));

// //  Register API Routes
// app.use("/api/auth", authRoutes); // Authentication routes
// app.use("/api/resumes", resumeRoutes); // Resume management routes
// app.use("/api/enhance", geminiRoutes); // AI enhancement routes

// // Legacy routes (backward compatibility)
// app.use("/api/resume", resumeTemplate1Routes);

// // Health check route
// app.get("/health", (req, res) => {
//   res.status(200).json({ status: "ok", message: "Server is running" });
// });

// // Error handling middleware
// app.use(errorHandler);

// // Start server
// async function startServer() {
//   try {
//     const isConnected = await connectToPostgreSQL(); //  Ensure PostgreSQL is connected before starting the server

//     if (!isConnected) {
//       console.error("❌ Failed to connect to PostgreSQL");
//       process.exit(1);
//     }

//     app.listen(PORT, () => {
//       console.log(`🚀 Server running on http://localhost:${PORT}`);
//     });
//   } catch (error) {
//     console.error("❌ Failed to start server:", error);
//     process.exit(1);
//   }
// }

// // Handle uncaught exceptions
// process.on("uncaughtException", (error) => {
//   console.error(" Uncaught Exception:", error);
//   process.exit(1);
// });

// // Handle unhandled promise rejections
// process.on("unhandledRejection", (error) => {
//   console.error(" Unhandled Rejection:", error);
//   process.exit(1);
// });

// startServer();



// server/server.js


const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const { connectToPostgreSQL } = require("./config/database");
const { errorHandler } = require("./utils/errorHandler");

// Import routes
const authRoutes = require("./routes/authRoutes");
const geminiRoutes = require("./routes/geminiRoutes");
const resumeRoutes = require("./routes/resumeRoutes");

// Dynamic / legacy routes
const dynamicResumeTemplateRoutes = require("./routes/dynamicRoutes/dynamicResumeRoutes");
const resumeTemplate1Routes = require("./routes/resumeTemplateRoutes/resumeTemplate1Route");

const app = express();
const PORT = process.env.PORT || 5000;

// ----------------- MIDDLEWARE -----------------
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(morgan("dev"));

// CORS whitelist: allows local dev and an optional FRONTEND_URL set in env for production
const FRONTEND_URL = process.env.FRONTEND_URL; // set this in production env e.g. https://your-frontend.com
const whitelist = [
  "http://localhost:5173", // Vite dev server
  "http://localhost:3000", // common dev port if used
];
if (FRONTEND_URL) whitelist.push(FRONTEND_URL);

app.use(
  cors({
    origin: function (origin, callback) {
      // allow requests with no origin (like curl or server-to-server)
      if (!origin) return callback(null, true);
      if (whitelist.indexOf(origin) !== -1) {
        return callback(null, true);
      } else {
        // in production you might prefer to silently block instead of erroring
        return callback(new Error("CORS policy: Origin not allowed"), false);
      }
    },
    credentials: true,
  })
);

// ----------------- API ROUTES -----------------
app.use("/api/auth", authRoutes);
app.use("/api/resumes", resumeRoutes);
app.use("/api/enhance", geminiRoutes);

// Legacy / compatibility
app.use("/api/resume", resumeTemplate1Routes);
app.use("/api/dynamic-resume", dynamicResumeTemplateRoutes);

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "Server is running" });
});

// ----------------- STATIC FILES & SPA SERVE -----------------
// Serve server-specific public assets (e.g. uploaded templates) at /templates
// Put your static template thumbnails, PDFs etc. in server/public/templates
app.use(
  "/templates",
  express.static(path.join(process.cwd(), "server", "public", "templates"))
);

// Serve the built React app from client/dist (make sure to run `npm run build` in client first)
const clientDistPath = path.join(process.cwd(), "client", "dist");
app.use(express.static(clientDistPath));

// SPA fallback: for any non-API route, return index.html so React Router can handle the route
app.get("*", (req, res, next) => {
  // If the request is for an API route, skip this and let the API handle it
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(clientDistPath, "index.html"), (err) => {
    if (err) {
      next(err);
    }
  });
});

// ----------------- ERROR HANDLER -----------------
app.use(errorHandler);

// ----------------- START SERVER -----------------
async function startServer() {
  try {
    const isConnected = await connectToPostgreSQL(); // ensure DB works

    if (!isConnected) {
      console.error("❌ Failed to connect to PostgreSQL");
      process.exit(1);
    }

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

// Uncaught handlers
process.on("uncaughtException", (error) => {
  console.error(" Uncaught Exception:", error);
  process.exit(1);
});
process.on("unhandledRejection", (error) => {
  console.error(" Unhandled Rejection:", error);
  process.exit(1);
});

startServer();
