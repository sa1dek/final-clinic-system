import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./PatientDetailView.css";

export const EditMedicalHistoryModal = ({
  isOpen,
  onClose,
  patient,
  onUpdate,
}: any) => {
  const { language } = useApp();
  const isArabic = language === "ar";

  // Initialize with existing data or empty strings
  const [history, setHistory] = useState({
    allergies: patient?.medical_history?.allergies || "",
    chronic_conditions: patient?.medical_history?.chronic_conditions || "",
    previous_surgeries: patient?.medical_history?.previous_surgeries || "",
    current_medications: patient?.medical_history?.current_medications || "",
    family_history: patient?.medical_history?.family_history || "",
  });

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setHistory({ ...history, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Update patient with new medical_history JSON
      await apiClient.patch(`/patients/${patient.id}`, {
        medical_history: history,
      });
      onUpdate(); // Refresh patient data
      onClose();
    } catch (error) {
      console.error(error);
      alert(isArabic ? "حدث خطأ" : "Error updating");
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: "700px" }}>
        <div className="modal-header">
          <h2>{isArabic ? "تعديل التاريخ المرضي" : "Edit Medical History"}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "الحساسية الدوائية" : "Allergies"}</label>
              <textarea
                name="allergies"
                rows={2}
                value={history.allergies}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>
                {isArabic ? "الأمراض المزمنة" : "Chronic Conditions"}
              </label>
              <textarea
                name="chronic_conditions"
                rows={2}
                value={history.chronic_conditions}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "عمليات سابقة" : "Previous Surgeries"}</label>
              <textarea
                name="previous_surgeries"
                rows={2}
                value={history.previous_surgeries}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>
                {isArabic ? "الأدوية الحالية" : "Current Medications"}
              </label>
              <textarea
                name="current_medications"
                rows={2}
                value={history.current_medications}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="form-group">
            <label>{isArabic ? "التاريخ العائلي" : "Family History"}</label>
            <textarea
              name="family_history"
              rows={2}
              value={history.family_history}
              onChange={handleChange}
            />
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
