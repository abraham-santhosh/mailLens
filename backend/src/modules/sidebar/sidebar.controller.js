import { syncUser } from "../../services/syncService.js";
import { getSidebarCounts } from "./sidebar.service.js";

export async function getSidebar(req, res) {
  try {
    const accessToken = req.headers.authorization?.replace("Bearer ", "");

    if (!accessToken) {
      return res.status(401).json({ error: "Missing access token" });
    }

    await syncUser(accessToken);

    const counts = await getSidebarCounts(accessToken);

    return res.json(counts);
  } catch (err) {
    console.error("Sidebar error:", err);
    return res.status(500).json({ error: err.message });
  }
}