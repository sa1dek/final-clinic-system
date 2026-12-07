import React, { useState, useEffect, useCallback } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import {
  Calendar,
  CalendarDays,
  Clock,
  Download,
  Printer,
  TrendingUp,
  DollarSign,
  Activity,
  FileText,
  Stethoscope,
  UserPlus,
  Wallet,
  Users,
  AlertTriangle,
} from "lucide-react";
import "./ReportsView.css";

export const ReportsView: React.FC = () => {
  const { language, tenant } = useApp();
  const isArabic = language === "ar";
  const currency = tenant?.settings?.currency || "EGP";

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const [selectedDate, setSelectedDate] = useState(today);
  const [summary, setSummary] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Check if the selected date is in the future
  const isFutureDate = new Date(selectedDate) > new Date(today);

  const fetchReport = useCallback(async (signal?: AbortSignal) => {
    if (isFutureDate) {
      setIsLoading(false);
      setSummary(null);
      setTransactions([]);
      return;
    }

    setIsLoading(true);
    setLoadError(false);
    setSummary(null);
    try {
      // Pass the same date for both start and end to get a single day report
      const [sumRes, transRes] = await Promise.all([
        apiClient.get(
          `/reports/summary?start_date=${selectedDate}&end_date=${selectedDate}`,
          { signal },
        ),
        apiClient.get(
          `/reports/transactions?start_date=${selectedDate}&end_date=${selectedDate}`,
          { signal },
        ),
      ]);
      if (signal?.aborted) return;
      setSummary(sumRes.data);
      setTransactions(transRes.data);
    } catch (error) {
      if (signal?.aborted) return;
      console.error("Failed to fetch report", error);
      setLoadError(true);
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [isFutureDate, selectedDate]);

  // Re-fetch automatically when date changes
  useEffect(() => {
    const controller = new AbortController();
    void fetchReport(controller.signal);
    return () => controller.abort();
  }, [fetchReport]);

  const exportToExcel = () => {
    if (!summary) return;
    let csvContent =
      "data:text/csv;charset=utf-8,Metric,Value\n" +
      `Total Patients,${summary.total_patients}\nVisits,${summary.total_visits}\nCompleted Services Revenue,${summary.completed_service_revenue}\nExpenses,${summary.total_expenses}\nWaiting,${summary.waiting_count}\nBooked,${summary.booked_count}\nNet Profit,${summary.net_profit}\nCollected,${summary.total_revenue}\n\n`;

    csvContent += "Date,Type,Description,Amount\n";
    transactions.forEach((t) => {
      csvContent += `${t.date},${t.type},"${t.description}",${t.amount}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `report_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => window.print();
  const formatMoney = (value: number | string) => `${new Intl.NumberFormat("en-EG", { maximumFractionDigits: 2 }).format(Number(value) || 0)} ${currency}`;
  const formattedSelectedDate = new Intl.DateTimeFormat(isArabic ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${selectedDate}T00:00:00`));

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "visit":
        return <Activity size={16} />;
      case "surgery":
        return <Stethoscope size={16} />;
      case "expense":
        return <Wallet size={16} />;
      case "patient":
        return <UserPlus size={16} />;
      default:
        return <FileText size={16} />;
    }
  };

  const getTransactionName = (type: string) => {
    if (isArabic) {
      if (type === "visit") return "كشف طبي";
      if (type === "surgery") return "عملية جراحية";
      if (type === "expense") return "مصروف";
      if (type === "patient") return "مريض جديد";
    } else {
      if (type === "visit") return "Visit";
      if (type === "surgery") return "Surgery";
      if (type === "expense") return "Expense";
      if (type === "patient") return "New Patient";
    }
    return type;
  };

  return (
    <div className="reports-container">
      {/* Header with Date Filter & Actions */}
      <div className="reports-header no-print">
        <div>
          <h1 className="page-title">
            {isArabic ? "التقارير المالية" : "Financial Reports"}
          </h1>
          <p className="page-subtitle">
            {isArabic
              ? "عرض ملخص الإيرادات والمصروفات"
              : "View revenue and expenses summary"}
          </p>
        </div>

        <div className="header-actions">
          {/* Date Filter */}
          <div className="date-filter-wrapper">
            <Calendar size={18} color="var(--color-text-secondary)" />
            <input
              type="date"
              className="date-filter-input"
              value={selectedDate}
              max={today}
              aria-label={isArabic ? "تاريخ التقرير" : "Report date"}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <button
            className="btn-outline"
            onClick={handlePrint}
            disabled={isFutureDate}
          >
            <Printer size={18} /> {isArabic ? "طباعة / PDF" : "Print / PDF"}
          </button>
          <button
            className="btn-outline"
            onClick={exportToExcel}
            disabled={isFutureDate}
          >
            <Download size={18} /> {isArabic ? "تصدير إكسيل" : "Export Excel"}
          </button>
        </div>
      </div>

      {/* Content */}
      {isFutureDate ? (
        <div className="empty-state future-warning">
          <AlertTriangle size={48} color="#D69E2E" />
          <p>
            {isArabic
              ? "هذا التاريخ لم يأت بعد، لا يمكن عرض تقرير له."
              : "This date has not arrived yet. Cannot generate a report."}
          </p>
        </div>
      ) : summary && !isLoading ? (
        <div className="report-content">
          <div className="print-header">
            <h2>OmniClinic Financial Report</h2>
            <p>{formattedSelectedDate}</p>
          </div>

          {/* KPI Cards */}
          <div className="kpi-grid">
            <div className="kpi-card glass-panel">
              <div className="kpi-icon" style={{ color: "var(--color-primary)" }}>
                <Users size={24} />
              </div>
              <div>
                <p>{isArabic ? "إجمالي المرضى" : "Total Patients"}</p>
                <h3>{new Intl.NumberFormat("en-EG").format(summary.total_patients)}</h3>
              </div>
            </div>
            <div className="kpi-card glass-panel">
              <div className="kpi-icon" style={{ color: "var(--color-primary)" }}>
                <CalendarDays size={24} />
              </div>
              <div>
                <p>{isArabic ? "زيارات التاريخ المحدد" : "Visits on selected date"}</p>
                <h3>{new Intl.NumberFormat("en-EG").format(summary.total_visits)}</h3>
              </div>
            </div>
            <div className="kpi-card glass-panel">
              <div className="kpi-icon" style={{ color: "#38A169" }}>
                <Activity size={24} />
              </div>
              <div>
                <p>{isArabic ? "إيراد الخدمات المكتملة" : "Completed Services Revenue"}</p>
                <h3>{formatMoney(summary.completed_service_revenue)}</h3>
              </div>
            </div>
            <div className="kpi-card glass-panel">
              <div className="kpi-icon" style={{ color: "#E53E3E" }}>
                <Wallet size={24} />
              </div>
              <div>
                <p>{isArabic ? "مصروفات التاريخ المحدد" : "Expenses on selected date"}</p>
                <h3>{formatMoney(summary.total_expenses)}</h3>
              </div>
            </div>
            <div className="kpi-card glass-panel">
              <div className="kpi-icon" style={{ color: "var(--color-info)" }}>
                <Clock size={24} />
              </div>
              <div>
                <p>{isArabic ? "في الانتظار بالتاريخ المحدد" : "Waiting on selected date"}</p>
                <h3>{new Intl.NumberFormat("en-EG").format(summary.waiting_count)}</h3>
              </div>
            </div>
            <div className="kpi-card glass-panel">
              <div className="kpi-icon" style={{ color: "#805AD5" }}>
                <Calendar size={24} />
              </div>
              <div>
                <p>{isArabic ? "حجوزات لم تصل بالتاريخ المحدد" : "Booked, not arrived on selected date"}</p>
                <h3>{new Intl.NumberFormat("en-EG").format(summary.booked_count)}</h3>
              </div>
            </div>
            <div className="kpi-card glass-panel">
              <div className="kpi-icon" style={{ color: summary.net_profit >= 0 ? "#38A169" : "#E53E3E" }}>
                <TrendingUp size={24} />
              </div>
              <div>
                <p>{isArabic ? "صافي الربح" : "Net Profit"}</p>
                <h3 style={{ color: summary.net_profit >= 0 ? "#38A169" : "#E53E3E" }}>
                  {formatMoney(summary.net_profit)}
                </h3>
              </div>
            </div>
            <div className="kpi-card glass-panel">
              <div className="kpi-icon" style={{ color: "#38A169" }}>
                <DollarSign size={24} />
              </div>
              <div>
                <p>{isArabic ? "المبلغ المحصل" : "Amount Collected"}</p>
                <h3>{formatMoney(summary.total_revenue)}</h3>
              </div>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="transactions-section glass-panel">
            <h3 className="section-title">
              {isArabic ? "سجل الحركات (دفتر اليومية)" : "Transactions Ledger"}
            </h3>
            <div className="table-responsive">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>{isArabic ? "التاريخ" : "Date"}</th>
                    <th>{isArabic ? "النوع" : "Type"}</th>
                    <th>{isArabic ? "البيان" : "Description"}</th>
                    <th>{isArabic ? "المبلغ" : "Amount"}</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center">
                        {isArabic
                          ? "لا توجد حركات مسجلة في هذا اليوم."
                          : "No transactions recorded on this day."}
                      </td>
                    </tr>
                  ) : (
                    transactions.map((t, idx) => (
                      <tr key={`${t.id}-${idx}`}>
                        <td>{t.date}</td>
                        <td>
                          <span className={`type-badge type-${t.type}`}>
                            {getTransactionIcon(t.type)}{" "}
                            {getTransactionName(t.type)}
                          </span>
                        </td>
                        <td>{t.description}</td>
                        <td
                          className={`amount ${t.amount > 0 ? "positive" : t.amount < 0 ? "negative" : "zero"}`}
                        >
                          {t.amount > 0 ? "+" : ""}
                          {formatMoney(t.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : loadError && !isLoading ? (
        <div className="empty-state report-error" role="alert">
          <p>{isArabic ? "تعذر تحميل التقرير. تحقق من الاتصال ثم أعد المحاولة." : "Could not load the report. Check your connection and try again."}</p>
          <button type="button" className="btn-outline" onClick={() => void fetchReport()}>{isArabic ? "إعادة المحاولة" : "Try again"}</button>
        </div>
      ) : (
        <div className="empty-state">
          <p>{isArabic ? "جاري تحميل التقرير…" : "Loading report…"}</p>
        </div>
      )}
    </div>
  );
};
