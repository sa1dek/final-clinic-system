import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { Plus, CheckCircle } from "lucide-react";
import { NewSurgeryModal } from "./NewSurgeryModal";
import { AddPaymentModal } from "./AddPaymentModal";
import "./SurgeriesView.css";

export const SurgeriesView: React.FC = () => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [surgeries, setSurgeries] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedSurgery, setSelectedSurgery] = useState<any>(null);

  const fetchSurgeries = async () => {
    const res = await apiClient.get("/surgeries/");
    setSurgeries(res.data);
  };

  useEffect(() => {
    fetchSurgeries();
  }, []);

  const markAsCompleted = async (id: string) => {
    await apiClient.patch(`/surgeries/${id}/status?status=completed`);
    fetchSurgeries();
  };

  return (
    <div className="surgeries-container">
      <div className="surgeries-header">
        <div>
          <h1 className="page-title">
            {isArabic ? "العمليات الجراحية" : "Surgeries"}
          </h1>
          <p className="page-subtitle">
            {isArabic
              ? "جدول ومتابعة العمليات الجراحية"
              : "Track surgical procedures"}
          </p>
        </div>
        <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} />{" "}
          {isArabic ? "جدولة عملية جراحية" : "Schedule Surgery"}
        </button>
      </div>

      <div className="surgeries-grid">
        {surgeries.map((surg) => {
          const remaining = Number(surg.cost) - Number(surg.paid_amount);
          const isFullyPaid = remaining <= 0;

          return (
            <div className="surgery-card" key={surg.id}>
              <div className="surgery-header">
                <span
                  className={`status-badge ${surg.status === "completed" ? "bg-green" : "bg-blue"}`}
                >
                  {surg.status === "completed"
                    ? isArabic
                      ? "تمت بنجاح"
                      : "Completed"
                    : isArabic
                      ? "مجدولة"
                      : "Scheduled"}
                </span>
                <h3>{surg.surgery_type}</h3>
              </div>

              <div className="surgery-details">
                <div className="detail-row">
                  <span className="label">
                    {isArabic ? "اسم المريض:" : "Patient:"}
                  </span>
                  <span className="val">
                    {surg.patient.first_name} {surg.patient.last_name} (
                    {surg.patient.code})
                  </span>
                </div>
                <div className="detail-row">
                  <span className="label">
                    {isArabic ? "المستشفى:" : "Hospital:"}
                  </span>
                  <span className="val">{surg.hospital || "-"}</span>
                </div>
                <div className="detail-row">
                  <span className="label">
                    {isArabic ? "تاريخ العملية:" : "Date:"}
                  </span>
                  <span className="val">{surg.surgery_date}</span>
                </div>
                <div className="detail-row">
                  <span className="label">
                    {isArabic ? "التكلفة:" : "Cost:"}
                  </span>
                  <span className="val font-bold">
                    {Number(surg.cost).toLocaleString("en-EG")} ج.م
                  </span>
                </div>

                <div className="financial-box">
                  <div className="detail-row">
                    <span className="label">
                      {isArabic ? "المدفوع:" : "Paid:"}
                    </span>
                    <span className="val text-green">
                      {Number(surg.paid_amount).toLocaleString("en-EG")} ج.م
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="label">
                      {isArabic ? "المتبقي:" : "Remaining:"}
                    </span>
                    <span className="val text-red">
                      {remaining.toLocaleString("en-EG")} ج.م
                    </span>
                  </div>
                </div>
              </div>

              <div className="surgery-actions">
                {!isFullyPaid && (
                  <button
                    className="btn-add-payment"
                    onClick={() => {
                      setSelectedSurgery(surg);
                      setIsPaymentModalOpen(true);
                    }}
                  >
                    {isArabic ? "إضافة مبلغ" : "Add Payment"}
                  </button>
                )}

                {surg.status === "scheduled" && (
                  <button
                    className="btn-complete"
                    onClick={() => markAsCompleted(surg.id)}
                  >
                    <CheckCircle size={16} />{" "}
                    {isArabic ? "تمت العملية" : "Mark Completed"}
                  </button>
                )}
                {surg.status === "completed" && (
                  <button className="btn-follow-up">
                    {isArabic ? "متابعة بعد الجراحة" : "Follow-up"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <NewSurgeryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSurgeryAdded={fetchSurgeries}
      />
      {selectedSurgery && (
        <AddPaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          onPaymentAdded={fetchSurgeries}
          surgeryId={selectedSurgery.id}
          remaining={
            Number(selectedSurgery.cost) - Number(selectedSurgery.paid_amount)
          }
        />
      )}
    </div>
  );
};
