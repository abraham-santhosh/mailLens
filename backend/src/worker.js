import "dotenv/config";
import { startHexTracking } from "./services/hex.js";
import { startBriefingScheduler } from "./services/aiResults.js";

startBriefingScheduler({ keepAlive: true });
startHexTracking();
