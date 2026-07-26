import express from "express";
import { getSidebar } from "./sidebar.controller.js";

const router = express.Router();

router.get("/sidebar", getSidebar);

export default router;