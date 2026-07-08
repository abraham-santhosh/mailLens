import { useEffect, useState } from "react";

import Sidebar from "../components/Sidebar/Sidebar";
import TopBar from "../components/Topbar/Topbar";
import CategoryTabs from "../components/CategoryTabs/CategoryTabs";
import Inbox from "../components/Inbox/Inbox";
import EmailViewer from "../components/EmailViewer/EmailViewer";

import useEmails from "../hooks/useEmails";
import { getEmail } from "../services/gmail";
import { fetchAnalytics, fetchAISummary, fetchDailyDigest } from "../services/api";

import { useMail } from "../context/MailContext";

import AIAssistant from "../components/AIAssistant/AIAssistant";
import Analytics from "../components/Analytics/Analytics";
import DailySummary from "../components/DailySummary/DailySummary";
import UpcomingReminders from "../components/UpcomingReminders/UpcomingReminders";

export default function Dashboard() {
  const {
    emails,
    loading,
    hasMore,
    loadMore,
    toggleEmailStar,
  } = useEmails();

  const {
    currentLabel,
    selectedEmailId,
    setSelectedEmailId,
    openedEmail,
    setOpenedEmail,
  } = useMail();

  const [analytics, setAnalytics] = useState(null);
  const [aiSummary, setAISummary] = useState(null);
  const [dailyDigest, setDailyDigest] = useState(null);

  useEffect(() => {
    async function fetchEmail() {
      if (!selectedEmailId) return;

      try {
        const email = await getEmail(selectedEmailId);
        setOpenedEmail(email);
      } catch (err) {
        console.error(err);
      }
    }

    fetchEmail();
  }, [selectedEmailId, setOpenedEmail]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [analyticsData, aiData, digestData] = await Promise.all([
          fetchAnalytics(),
          fetchAISummary(),
          fetchDailyDigest(),
        ]);
        
        setAnalytics(analyticsData);
        setAISummary(aiData);
        setDailyDigest(digestData);
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      }
    }

    loadDashboardData();
  }, []);

  return (
    <div className="flex h-screen bg-[#07090D] text-white overflow-hidden">
      {/* Background */}
      <div
        className="
          absolute
          inset-0
          pointer-events-none
          bg-[radial-gradient(circle_at_top,#1e3a8a22,transparent_45%),radial-gradient(circle_at_right,#7c3aed18,transparent_35%)]
        "
      />

      {/* Sidebar */}
      <Sidebar />

      {/* Main Area */}
      <div className="flex-1 flex flex-col overflow-hidden">

        <TopBar />

        <div className="flex flex-1 overflow-hidden">

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto">

            <div className="px-8 py-6">

              {/* Show Category Tabs only in Inbox */}
              {!openedEmail && currentLabel === "INBOX" && (
                <CategoryTabs />
              )}

              <div className="mt-6">

                {openedEmail ? (
                  <EmailViewer email={openedEmail} />
                ) : (
                  <Inbox
                     emails={emails}
                    loading={loading}
                    hasMore={hasMore}
                    loadMore={loadMore}
                    onEmailClick={setSelectedEmailId}
                    onToggleStar={toggleEmailStar}
                    />
                )}

              </div>

            </div>

          </main>

          {/* Right Panel */}
          {!openedEmail && (
            <aside
              className="
                w-[390px]
                border-l
                border-white/5
                bg-[#07090D]
                overflow-y-auto
              "
            >
              <div className="space-y-6 p-6">

                <AIAssistant aiSummary={aiSummary} />

                <Analytics analytics={analytics} />

                <DailySummary digest={dailyDigest} />

                <UpcomingReminders reminders={aiSummary?.deadlines || []} />

              </div>
            </aside>
          )}

        </div>

      </div>

    </div>
  );
}