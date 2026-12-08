import { getConversation, hexTurn } from "../services/hexConversation.js";
import { investigate, listCases, refreshCase, resolveCase, sendCase, trackCase, trashCase } from "../services/hex.js";
import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import { aiRoute, chatInbox, connectGmail, disconnectGmail, getInsights, getReply, getWorkspace, searchInbox, updatePreference } from "../controllers/aiController.js";

const router = express.Router();

router.use("/ai", authenticateToken);
router.get("/ai/workspace", aiRoute(getWorkspace));
router.post("/ai/briefing-gmail", aiRoute(connectGmail));
router.delete("/ai/briefing-gmail", aiRoute(disconnectGmail));
router.put("/ai/preferences", aiRoute(updatePreference));
router.post("/ai/insights/:emailId", aiRoute(getInsights, { meter: true }));
router.post("/ai/reply/:emailId", aiRoute(getReply, { meter: true }));
router.post("/ai/search", aiRoute(searchInbox, { meter: true }));
router.post("/ai/chat", aiRoute(chatInbox, { meter: true }));

router.post("/ai/hex", aiRoute(investigate));
router.post("/ai/hex/conversations", aiRoute(hexTurn));
router.get("/ai/hex/conversations/:id", aiRoute(getConversation));
router.get("/ai/hex/cases", aiRoute(listCases));
router.post("/ai/hex/cases/:id/track", aiRoute(trackCase));
router.post("/ai/hex/cases/:id/refresh", aiRoute(refreshCase));
router.post("/ai/hex/cases/:id/resolve", aiRoute(resolveCase));
router.post("/ai/hex/cases/:id/send", aiRoute(sendCase));

router.post("/ai/hex/cases/:id/trash", aiRoute(trashCase));

export default router;
