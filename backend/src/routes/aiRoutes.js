import express from "express";
import { getAISummary, getSmartReplies, getDailyDigest } from "../controllers/aiController.js";

const router = express.Router();

router.get("/ai/summary", getAISummary);
router.get("/ai/smart-replies/:emailId", getSmartReplies);
router.get("/ai/daily-digest", getDailyDigest);

export default router;