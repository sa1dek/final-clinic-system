import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./SurgeriesView.css"; // Reuse styles

export const NewSurgeryModal = ({ isOpen, onClose, onSurgeryAdded }: any) => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [patients, setPatients] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    patient_id: "",
    surgery_type: "",
    surgery_date: new Date().toISOString().split("T")[0],
    hospital: "",
    surgeon: "",
    cost: "",
    paid_amount: "0",
    notes: "",
  });

  useEffect(() => {
    if (isOpen) {
      apiClient.get("/patients/").then((res) => {
        setPatients(res.data);
        if (res.data.length > 0)
          setFormData((prev) => ({ ...prev, patient_id: res.data[0].id }));
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post("/surgeries/", {
      ...formData,
      cost: parseFloat(formData.cost),
      paid_amount: parseFloat(formData.paid_amount),
    });
    onSurgeryAdded();
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{isArabic ? "جدولة عملية جراحية" : "Schedule Surgery"}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "المريض" : "Patient"}</label>
              <select
                required
                value={formData.patient_id}
                onChange={(e) =>
                  setFormData({ ...formData, patient_id: e.target.value })
                }
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.first_name} {p.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>{isArabic ? "نوع العملية" : "Surgery Type"}</label>
              <input
                required
                type="text"
                value={formData.surgery_type}
                onChange={(e) =>
                  setFormData({ ...formData, surgery_type: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "التاريخ" : "Date"}</label>
              <input
                required
                type="date"
                value={formData.surgery_date}
                onChange={(e) =>
                  setFormData({ ...formData, surgery_date: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>{isArabic ? "المستشفى" : "Hospital"}</label>
              <input
                type="text"
                value={formData.hospital}
                onChange={(e) =>
                  setFormData({ ...formData, hospital: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "التكلفة الإجمالية" : "Total Cost"}</label>
              <input
                required
                type="number"
                value={formData.cost}
                onChange={(e) =>
                  setFormData({ ...formData, cost: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>
                {isArabic ? "المبلغ المدفوع (مقدم)" : "Initial Payment"}
              </label>
              <input
                type="number"
                value={formData.paid_amount}
                onChange={(e) =>
                  setFormData({ ...formData, paid_amount: e.target.value })
                }
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-outline" onClick={onClose}>
              {isArabic ? "إلغاء" : "Cancel"}
            </button>
            <button type="submit" className="btn-primary">
              {isArabic ? "حفظ" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
