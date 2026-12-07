import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { Plus, Stethoscope, Trash2, CheckSquare, Square, Wallet } from "lucide-react";
import { NewVisitModal } from "./NewVisitModal";
import { formatTime12Hour } from "../../utils/time";
import "./VisitsView.css";

interface Visit {
  id: string;
  visit_date: string;
  visit_time: string | null;
  queue_status: "scheduled" | "waiting" | "in_progress" | "completed" | "cancelled";
  chief_complaint: string;
  treatment: string;
  cost: number;
  paid_amount: number;
  balance_due: number;
  payment_status: "unpaid" | "partial" | "paid";
  patient: { first_name: string; last_name: string; code: string };
}

const getLocalDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

export const VisitsView: React.FC = () => {
  const { language, tenant } = useApp();
  const isArabic = language === "ar";
  const currency = tenant?.settings?.currency || "EGP";
  const formatMoney = (value: number) => `${new Intl.NumberFormat("en-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} ${currency}`;
  const [visits, setVisits] = useState<Visit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [paymentVisitId, setPaymentVisitId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(getLocalDate());

  const fetchVisits = async () => {
    try {
      const res = await apiClient.get("/visits/");
      setVisits(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVisits();
  }, []);

  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedIds(new Set());
  };

  const toggleSelectVisit = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === visits.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visits.map((v) => v.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    const confirmMsg = isArabic
      ? `هل أنت متأكد من حذف ${selectedIds.size} زيارة؟`
      : `Are you sure you want to delete ${selectedIds.size} visits?`;

    if (window.confirm(confirmMsg)) {
      try {
        await apiClient.post("/visits/bulk-delete", {
          visit_ids: Array.from(selectedIds),
        });
        setIsSelectionMode(false);
        setSelectedIds(new Set());
        fetchVisits();
      } catch (error) {
        console.error("Failed to delete visits", error);
        alert(isArabic ? "حدث خطأ أثناء الحذف" : "Error deleting visits");
      }
    }
  };

  // Helper to format date string to YYYY-MM-DD
  const formatDate = (dateString: string) => {
    return dateString.split("T")[0];
  };

  const statusLabel = (status: Visit["queue_status"]) => {
    const labels = {
      scheduled: isArabic ? "محجوز" : "Scheduled",
      waiting: isArabic ? "ينتظر" : "Waiting",
      in_progress: isArabic ? "داخل الكشف" : "In progress",
      completed: isArabic ? "مكتمل" : "Completed",
      cancelled: isArabic ? "ملغي" : "Cancelled",
    };
    return labels[status];
  };

  const handleStatusChange = async (visitId: string, queue_status: Visit["queue_status"]) => {
    try {
      await apiClient.patch(`/visits/${visitId}`, { queue_status });
      await fetchVisits();
    } catch (error) {
      console.error("Failed to update visit status", error);
      alert(isArabic ? "تعذر تحديث حالة الزيارة" : "Could not update visit status");
    }
  };

  const handleAddPayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!paymentVisitId || Number(paymentAmount) <= 0) return;
    try {
      await apiClient.post(`/visits/${paymentVisitId}/payments`, {
        amount: Number(paymentAmount),
        payment_date: paymentDate,
      });
      setPaymentVisitId(null);
      setPaymentAmount("");
      setPaymentDate(getLocalDate());
      await fetchVisits();
    } catch (error: any) {
      const detail = error?.response?.data?.detail;
      alert(detail || (isArabic ? "تعذر تسجيل الدفعة" : "Could not record payment"));
    }
  };

  return (
    <div className="visits-container">
      <div className="visits-header">
        <div>
          <h1 className="page-title">
            {isArabic ? "الزيارات والكشوفات" : "Visits & Exams"}
          </h1>
          <p className="page-subtitle">
            {isArabic
              ? `إجمالي الكشوفات المسجلة: ${visits.length}`
              : `Total recorded: ${visits.length}`}
          </p>
        </div>

        <div className="header-actions">
          {isSelectionMode ? (
            <>
              <button className="btn-outline" onClick={toggleSelectionMode}>
                {isArabic ? "إلغاء" : "Cancel"}
              </button>
              <button
                className="btn-danger-solid"
                onClick={handleBulkDelete}
                disabled={selectedIds.size === 0}
              >
                <Trash2 size={18} />
                {isArabic
                  ? `حذف المحدد (${selectedIds.size})`
                  : `Delete Selected (${selectedIds.size})`}
              </button>
            </>
          ) : (
            <>
              <button
                className="btn-danger-outline"
                onClick={toggleSelectionMode}
              >
                <Trash2 size={18} />{" "}
                {isArabic ? "مسح الزيارات" : "Delete Visits"}
              </button>
              <button
                className="btn-primary"
                onClick={() => setIsModalOpen(true)}
              >
                <Plus size={18} />{" "}
                {isArabic ? "تسجيل كشف طبي جديد" : "New Visit"}
              </button>
            </>
          )}
        </div>
      </div>

      {isSelectionMode && (
        <div className="selection-toolbar">
          <button className="select-all-btn" onClick={toggleSelectAll}>
            {selectedIds.size === visits.length && visits.length > 0 ? (
              <CheckSquare size={18} />
            ) : (
              <Square size={18} />
            )}
            {isArabic ? "تحديد الكل" : "Select All"}
          </button>
          <span className="selection-count">
            {isArabic
              ? `تم تحديد ${selectedIds.size} زيارة`
              : `${selectedIds.size} selected`}
          </span>
        </div>
      )}

      <div className={`visits-list${visits.length === 0 ? " visits-list-empty" : ""}`}>
        {isLoading ? (
          <p className="text-center">
            {isArabic ? "جاري التحميل..." : "Loading..."}
          </p>
        ) : visits.length === 0 ? (
          <div className="empty-state-card">
            <Stethoscope size={48} color="#A0AEC0" />
            <p>
              {isArabic
                ? "لا توجد كشوفات مسجلة حتى الآن."
                : "No visits recorded yet."}
            </p>
          </div>
        ) : (
          visits.map((visit) => (
            <div
              className={`visit-card ${isSelectionMode && selectedIds.has(visit.id) ? "selected" : ""}`}
              key={visit.id}
            >
              <div className="visit-card-header">
                <div className="patient-info">
                  {isSelectionMode && (
                    <input
                      type="checkbox"
                      className="visit-checkbox"
                      checked={selectedIds.has(visit.id)}
                      onChange={() => toggleSelectVisit(visit.id)}
                    />
                  )}
                  <div className="patient-name-wrapper">
                    <h3>
                      {visit.patient.first_name} {visit.patient.last_name}
                    </h3>
                    <span className="patient-code">({visit.patient.code})</span>
                  </div>
                </div>
                <div className="visit-meta">
                  <span className="visit-date">
                    {formatDate(visit.visit_date)} {formatTime12Hour(visit.visit_time)}
                  </span>
                  <span className="visit-cost">
                    {formatMoney(Number(visit.cost))}
                  </span>
                  <span className={`visit-status status-${visit.queue_status}`}>{statusLabel(visit.queue_status)}</span>
                </div>
              </div>
              <div className="visit-card-body">
                <div className="complaint-section">
                  <p className="section-label">
                    {isArabic ? "الشكوى الرئيسية:" : "Chief Complaint:"}
                  </p>
                  <p className="section-text">{visit.chief_complaint}</p>
                </div>
                {visit.treatment && (
                  <div className="treatment-section">
                    <p className="section-label">
                      {isArabic ? "الخطة العلاجية:" : "Treatment Plan:"}
                    </p>
                    <p className="section-text">{visit.treatment}</p>
                  </div>
                )}
                <div className="visit-payment-summary">
                  <span>{isArabic ? "المحصل:" : "Received:"} {formatMoney(Number(visit.paid_amount))}</span>
                  <span>{isArabic ? "المتبقي:" : "Due:"} {formatMoney(Number(visit.balance_due))}</span>
                  <span>{isArabic ? "الدفع:" : "Payment:"} {visit.payment_status === "paid" ? (isArabic ? "مكتمل" : "Paid") : visit.payment_status === "partial" ? (isArabic ? "جزئي" : "Partial") : (isArabic ? "غير مدفوع" : "Unpaid")}</span>
                </div>
                <div className="visit-card-actions">
                  <label>
                    <span>{isArabic ? "حالة الموعد" : "Visit status"}</span>
                    <select value={visit.queue_status} onChange={(event) => handleStatusChange(visit.id, event.target.value as Visit["queue_status"])}>
                      {(["scheduled", "waiting", "in_progress", "completed", "cancelled"] as const).map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                    </select>
                  </label>
                  {visit.balance_due > 0 && <button type="button" className="btn-outline" onClick={() => { setPaymentVisitId(visit.id); setPaymentAmount(""); }}><Wallet size={16} />{isArabic ? "تسجيل دفعة" : "Add payment"}</button>}
                </div>
                {paymentVisitId === visit.id && (
                  <form className="visit-payment-form" onSubmit={handleAddPayment}>
                    <label>{isArabic ? "المبلغ" : "Amount"}<input type="number" min="0.01" max={visit.balance_due} step="0.01" required value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /></label>
                    <label>{isArabic ? "تاريخ التحصيل" : "Payment date"}<input type="date" required value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} /></label>
                    <button type="submit" className="btn-primary">{isArabic ? "حفظ الدفعة" : "Save payment"}</button>
                    <button type="button" className="btn-outline" onClick={() => setPaymentVisitId(null)}>{isArabic ? "إلغاء" : "Cancel"}</button>
                  </form>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <NewVisitModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onVisitAdded={fetchVisits}
      />
    </div>
  );
};
