import express from "express";
import { getEmails, getEmailById, getAttachment } from "../controllers/gmailController.js";

const router = express.Router();

router.get("/emails", getEmails);
router.get("/emails/:id", getEmailById);
router.get("/emails/:messageId/attachments/:attachmentId", getAttachment);

export default router;
