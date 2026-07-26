import express from "express";
import {
  getAnalytics,
} from "../modules/analytics/analytics.controller.js";

const router = express.Router();

router.get("/analytics", getAnalytics);

export default router;