import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./SurgeriesView.css";

export const AddPaymentModal = ({
  isOpen,
  onClose,
  onPaymentAdded,
  surgeryId,
  remaining,
}: any) => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [amount, setAmount] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post(`/surgeries/${surgeryId}/payments`, {
      amount: parseFloat(amount),
    });
    onPaymentAdded();
    onClose();
    setAmount("");
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: "400px" }}>
        <div className="modal-header">
          <h2>{isArabic ? "إضافة دفعة جديدة" : "Add Payment"}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>
              {isArabic
                ? `المبلغ المتبقي: ${remaining} ج.م`
                : `Remaining: ${remaining} EGP`}
            </label>
            <input
              required
              type="number"
              max={remaining}
              placeholder={isArabic ? "قيمة الدفعة" : "Payment Amount"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-outline" onClick={onClose}>
              {isArabic ? "إلغاء" : "Cancel"}
            </button>
            <button type="submit" className="btn-primary">
              {isArabic ? "تأكيد الدفع" : "Confirm Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
