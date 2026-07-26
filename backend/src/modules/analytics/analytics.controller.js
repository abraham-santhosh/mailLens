import {
  getInboxHealth,
  getCategoryBreakdown,
  getTopContacts,
  getEmailTrends,
  getProductivityMetrics,
} from "./analytics.service.js";
import { syncUser } from "../../services/syncService.js";

export async function getAnalytics(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");
    
    if (!accessToken) {
      return res.status(401).json({ error: "Missing access token" });
    }

    const user = await syncUser(accessToken);

    const [inboxHealth, categoryBreakdown, topContacts, emailTrends, productivityMetrics] = await Promise.all([
      getInboxHealth(user.id),
      getCategoryBreakdown(user.id),
      getTopContacts(user.id),
      getEmailTrends(user.id),
      getProductivityMetrics(user.id),
    ]);

    return res.json({
      inboxHealth,
      categoryBreakdown,
      topContacts,
      emailTrends,
      productivityMetrics,
    });
  } catch (err) {
    console.error("Error fetching analytics:", err);
    return res.status(500).json({ error: err.message });
  }
}