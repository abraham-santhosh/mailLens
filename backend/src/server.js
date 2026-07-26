import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { swaggerUi, swaggerSpec } from "./swagger.js";
import gmailRoutes from "./routes/gmailRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import sidebarRoutes from "./modules/sidebar/sidebar.routes.js";
dotenv.config();

const app = express();

// Fix CORS by explicitly allowing your Vite frontend development server
app.use(cors({
  origin: "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));

app.use(express.json());

// Routes
app.use("/api", gmailRoutes);
app.use("/api", aiRoutes);
app.use("/api", analyticsRoutes);
app.use("/api", sidebarRoutes);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 MailLens Backend running on port ${PORT}`);
});