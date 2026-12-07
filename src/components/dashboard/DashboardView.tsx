import React, { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import {
  Users,
  CalendarDays,
  Activity,
  Brain,
  Clock,
  UserPlus,
  Wallet,
} from "lucide-react";
import { NewVisitModal } from "../visits/NewVisitModal";
import { formatTime12Hour } from "../../utils/time";
import "./DashboardView.css";

const DashboardLineChart = lazy(() => import("./DashboardLineChart"));

interface DashboardStats {
  total_patients: number;
  today_visits: number;
  today_revenue: number;
  today_expenses: number;
  today_waiting: number;
  today_not_arrived: number;
}

interface DashboardPatient {
  id: string;
  code: string;
  first_name: string;
  last_name: string;
  phone: string | null;
}

interface TodayVisit {
  id: string;
  visit_date: string;
  visit_time: string | null;
  queue_status: "scheduled" | "waiting" | "in_progress" | "completed" | "cancelled";
  patient: DashboardPatient;
}

export const DashboardView: React.FC = () => {
  const { currentUser, language, tenant, setCurrentTab, setSelectedPatientId } = useApp();
  const isArabic = language === "ar";
  const currency = tenant?.settings?.currency || "EGP";
  const formatMoney = (value: number) => `${new Intl.NumberFormat("en-EG", { maximumFractionDigits: 2 }).format(value)} ${currency}`;

  const [stats, setStats] = useState<DashboardStats>({
    total_patients: 0,
    today_visits: 0,
    today_revenue: 0,
    today_expenses: 0,
    today_waiting: 0,
    today_not_arrived: 0,
  });
  const [recentPatients, setRecentPatients] = useState<DashboardPatient[]>([]);
  const [todayVisits, setTodayVisits] = useState<TodayVisit[]>([]);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);

  // Default is now 'day'
  const [chartPeriod, setChartPeriod] = useState<"day" | "week" | "month">(
    "day",
  );
  const [chartData, setChartData] = useState<any>({
    labels: [],
    revenue: [],
    expenses: [],
  });

  const refreshDashboard = useCallback(async () => {
    try {
      const [statsResponse, visitsResponse, patientsResponse] = await Promise.all([
        apiClient.get("/dashboard/stats"),
        apiClient.get("/dashboard/today-visits"),
        apiClient.get("/patients/"),
      ]);
      setStats((current) => ({ ...current, ...statsResponse.data }));
      setTodayVisits(visitsResponse.data);
      setRecentPatients(patientsResponse.data.slice(0, 5));
    } catch (error) {
      console.error("Could not refresh dashboard", error);
    }
  }, []);

  useEffect(() => {
    refreshDashboard();
    const interval = window.setInterval(refreshDashboard, 30_000);
    return () => window.clearInterval(interval);
  }, [refreshDashboard]);

  useEffect(() => {
    apiClient
      .get(`/dashboard/chart-data?period=${chartPeriod}`)
      .then((res) => setChartData(res.data))
      .catch(console.error);
  }, [chartPeriod]);

  const statusLabel = (status: TodayVisit["queue_status"]) => ({
    scheduled: isArabic ? "لم يصل" : "Not arrived",
    waiting: isArabic ? "ينتظر" : "Waiting",
    in_progress: isArabic ? "داخل الكشف" : "In consultation",
    completed: isArabic ? "انتهى" : "Completed",
    cancelled: isArabic ? "ملغي" : "Cancelled",
  })[status];

  const advanceVisit = async (visit: TodayVisit) => {
    const nextStatus = visit.queue_status === "scheduled" ? "waiting" : visit.queue_status === "waiting" ? "in_progress" : "completed";
    try {
      await apiClient.patch(`/visits/${visit.id}`, { queue_status: nextStatus });
      await refreshDashboard();
    } catch (error) {
      console.error("Could not update queue status", error);
    }
  };

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="dashboard-header">
        <div>
          <h1 className="welcome-text">
            {isArabic
              ? `مرحباً بك، ${currentUser?.full_name}`
              : `Welcome, ${currentUser?.full_name}`}
          </h1>
          <p className="clinic-date">
            {tenant?.name || (isArabic ? "عيادة أومني" : "OmniClinic")}
          </p>
        </div>
      </div>

      <section className="dashboard-patient-register glass-panel" aria-labelledby="dashboard-patients-title">
        <div className="dashboard-section-heading">
          <div><h2 id="dashboard-patients-title">{isArabic ? "سجل المرضى" : "Patient Register"}</h2><p>{isArabic ? "أحدث المرضى المسجلين في العيادة" : "Recently registered patients"}</p></div>
          <button type="button" className="btn-outline" onClick={() => setCurrentTab("patients")}>{isArabic ? "فتح السجل" : "Open register"}</button>
        </div>
        {recentPatients.length ? <div className="dashboard-patient-list">{recentPatients.map((patient) => <button type="button" className="dashboard-patient-row" key={patient.id} onClick={() => { setSelectedPatientId(patient.id); setCurrentTab("patient-detail"); }}><span className="dashboard-patient-name">{patient.first_name} {patient.last_name}</span><span>{patient.code}</span><span dir="ltr">{patient.phone || "—"}</span></button>)}</div> : <p className="dashboard-empty-inline">{isArabic ? "لا يوجد مرضى مسجلون بعد." : "No patients registered yet."}</p>}
      </section>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon bg-teal-light">
            <Users color="#5FC5B6" />
          </div>
          <div>
            <p className="kpi-title">
              {isArabic ? "إجمالي المرضى" : "Total Patients"}
            </p>
            <h3 className="kpi-value">{stats.total_patients}</h3>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-blue-light">
            <CalendarDays color="#3182CE" />
          </div>
          <div>
            <p className="kpi-title">
              {isArabic ? "زيارات اليوم" : "Visits Today"}
            </p>
            <h3 className="kpi-value">{stats.today_visits}</h3>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-purple-light">
            <Activity color="#805AD5" />
          </div>
          <div>
            <p className="kpi-title">
              {isArabic ? "إيراد الخدمات المكتملة اليوم" : "Today's Completed Services Revenue"}
            </p>
            <h3 className="kpi-value">{formatMoney(stats.today_revenue)}</h3>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-purple-light"><Wallet color="#805AD5" /></div>
          <div>
            <p className="kpi-title">{isArabic ? "مصروفات اليوم" : "Today's Expenses"}</p>
            <h3 className="kpi-value">{formatMoney(stats.today_expenses)}</h3>
          </div>
        </div>
        <div className="kpi-card"><div className="kpi-icon bg-blue-light"><Clock color="#3182CE" /></div><div><p className="kpi-title">{isArabic ? "في الانتظار الآن" : "Waiting Now"}</p><h3 className="kpi-value">{stats.today_waiting}</h3></div></div>
        <div className="kpi-card"><div className="kpi-icon bg-purple-light"><CalendarDays color="#805AD5" /></div><div><p className="kpi-title">{isArabic ? "حجوزات لم تصل" : "Not Arrived"}</p><h3 className="kpi-value">{stats.today_not_arrived}</h3></div></div>
      </div>

      {/* Swapped Layout: Left Column (Booking), Right Column (Chart + AI) */}
      <div className="dashboard-split-layout">
        {/* Left Column (Booking) */}
        <div className="side-column">
          <div className="booking-card glass-panel">
            <div className="booking-header">
              <h3 className="card-title">
                <Clock size={18} />{" "}
                {isArabic ? "حجوزات اليوم والانتظار" : "Today's Appointments & Queue"}
              </h3>
            </div>

            <div className="booking-body">
              {todayVisits.length ? <div className="dashboard-appointment-list">{todayVisits.map((visit) => <article className="dashboard-appointment" key={visit.id}>
                <div className="dashboard-appointment-heading"><strong>{visit.patient.first_name} {visit.patient.last_name}</strong><span className={`visit-status status-${visit.queue_status}`}>{statusLabel(visit.queue_status)}</span></div>
                <div className="dashboard-appointment-meta"><span>{visit.visit_date}</span><time>{formatTime12Hour(visit.visit_time)}</time><span>{visit.patient.code}</span></div>
                <p className="attendance-state">{["waiting", "in_progress"].includes(visit.queue_status) ? (isArabic ? "المريض موجود في العيادة" : "Patient is at the clinic") : visit.queue_status === "scheduled" ? (isArabic ? "المريض لم يصل بعد" : "Patient has not arrived") : statusLabel(visit.queue_status)}</p>
                {!["completed", "cancelled"].includes(visit.queue_status) && <button type="button" className="btn-outline" onClick={() => advanceVisit(visit)}>{visit.queue_status === "scheduled" ? (isArabic ? "تسجيل الوصول" : "Check in") : visit.queue_status === "waiting" ? (isArabic ? "بدء الكشف" : "Start visit") : (isArabic ? "إنهاء الزيارة" : "Complete visit")}</button>}
              </article>)}</div> : <div className="empty-state"><UserPlus size={40} color="var(--color-text-secondary)" opacity={0.5} /><p>{isArabic ? "لا توجد حجوزات اليوم." : "No appointments today."}</p></div>}
            </div>

            <div className="booking-footer">
              <button
                className="btn-primary"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => setIsVisitModalOpen(true)}
              >
                <UserPlus size={18} />{" "}
                {isArabic ? "إضافة حجز / زيارة" : "Add Appointment / Visit"}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (Chart & AI) */}
        <div className="main-column">
          {/* Chart Card */}
          <div className="chart-card glass-panel">
            <div className="chart-header">
              <h3 className="card-title">
                {isArabic ? "نظرة عامة على الأداء" : "Performance Overview"}
              </h3>

              {/* Custom Controls (Legend + Filters) */}
              <div className="chart-controls">
                <div className="custom-legend">
                  <div className="legend-item">
                    <span className="legend-dot revenue"></span>{" "}
                    {isArabic ? "الإيرادات" : "Revenue"}
                  </div>
                  <div className="legend-item">
                    <span className="legend-dot expense"></span>{" "}
                    {isArabic ? "المصروفات" : "Expenses"}
                  </div>
                </div>

                <div className="chart-filters">
                  <button
                    className={chartPeriod === "day" ? "active" : ""}
                    onClick={() => setChartPeriod("day")}
                  >
                    {isArabic ? "اليوم" : "Day"}
                  </button>
                  <button
                    className={chartPeriod === "week" ? "active" : ""}
                    onClick={() => setChartPeriod("week")}
                  >
                    {isArabic ? "أسبوع" : "Week"}
                  </button>
                  <button
                    className={chartPeriod === "month" ? "active" : ""}
                    onClick={() => setChartPeriod("month")}
                  >
                    {isArabic ? "شهر" : "Month"}
                  </button>
                </div>
              </div>
            </div>

            <div className="chart-wrapper">
              <Suspense fallback={<div className="chart-loading">{isArabic ? "جاري تحميل الرسم..." : "Loading chart..."}</div>}>
                <DashboardLineChart data={chartData} isArabic={isArabic} />
              </Suspense>
            </div>
          </div>

          {/* AI Assistant */}
          <div className="ai-card glass-panel">
            <div className="ai-card-content">
              <div>
                <h3>
                  <Brain size={20} />{" "}
                  {isArabic ? "المساعد السريري AI" : "Clinical AI Assistant"}
                </h3>
                <p>
                  {isArabic
                    ? "قم بتحليل الحالات السريرية واقتراح التشخيصات بمساعدة الذكاء الاصطناعي."
                    : "Analyze clinical cases and suggest diagnoses with AI."}
                </p>
              </div>
              <button
                className="btn-primary"
                onClick={() => setCurrentTab("ai")}
              >
                {isArabic ? "استشارة جديدة" : "New Consultation"}
              </button>
            </div>
          </div>
        </div>
      </div>
      <NewVisitModal isOpen={isVisitModalOpen} onClose={() => setIsVisitModalOpen(false)} onVisitAdded={refreshDashboard} />
    </div>
  );
};
