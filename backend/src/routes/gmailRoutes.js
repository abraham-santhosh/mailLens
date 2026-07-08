import express from "express";
import { getEmails, getEmailById } from "../controllers/gmailController.js";

const router = express.Router();

router.get("/emails", getEmails);
router.get("/emails/:id", getEmailById); // 🚀 Handles GET requests for single emails

export default router;