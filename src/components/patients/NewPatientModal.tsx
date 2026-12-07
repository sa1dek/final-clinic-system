import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./NewPatientModal.css";

interface NewPatientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPatientAdded: () => void;
}

export const NewPatientModal: React.FC<NewPatientModalProps> = ({
  isOpen,
  onClose,
  onPatientAdded,
}) => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    gender: "",
    dob: "",
    blood_type: "",
    notes: "",
  });

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await apiClient.post("/patients/", {
        ...formData,
        dob: formData.dob || null,
        blood_type: formData.blood_type || null,
        phone: formData.phone.trim(),
        gender: formData.gender || null,
        notes: formData.notes || null,
      });
      onPatientAdded(); // Refresh list
      onClose(); // Close modal
      setFormData({
        first_name: "",
        last_name: "",
        phone: "",
        gender: "",
        dob: "",
        blood_type: "",
        notes: "",
      }); // Reset
    } catch (error) {
      console.error("Failed to add patient", error);
      const response = (error as { response?: { status?: number; data?: { detail?: string } } }).response;
      const message = response?.status === 409
        ? (isArabic ? "رقم الهاتف مسجل لمريض آخر بالفعل" : "This phone number already belongs to another patient")
        : response?.data?.detail || (isArabic ? "حدث خطأ أثناء الحفظ" : "Error saving patient");
      alert(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{isArabic ? "إضافة مريض جديد" : "Add New Patient"}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="patient-first-name">{isArabic ? "الاسم الأول" : "First Name"} *</label>
              <input
                id="patient-first-name"
                required
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="patient-last-name">{isArabic ? "اسم العائلة" : "Last Name"} *</label>
              <input
                id="patient-last-name"
                required
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="patient-phone">{isArabic ? "رقم الهاتف" : "Phone"} *</label>
              <input
                id="patient-phone"
                required
                type="tel"
                minLength={7}
                maxLength={30}
                autoComplete="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                dir="ltr"
              />
            </div>
            <div className="form-group">
              <label htmlFor="patient-dob">{isArabic ? "تاريخ الميلاد" : "Date of Birth"}</label>
              <input
                id="patient-dob"
                type="date"
                name="dob"
                value={formData.dob}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="patient-gender">{isArabic ? "النوع" : "Gender"}</label>
              <select
                id="patient-gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="">{isArabic ? "غير محدد" : "Not specified"}</option>
                <option value="male">{isArabic ? "ذكر" : "Male"}</option>
                <option value="female">{isArabic ? "أنثى" : "Female"}</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="patient-blood-type">{isArabic ? "فصيلة الدم" : "Blood Type"}</label>
              <select
                id="patient-blood-type"
                name="blood_type"
                value={formData.blood_type}
                onChange={handleChange}
              >
                <option value="">-</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="patient-notes">
              {isArabic
                ? "ملاحظات (حساسية، أمراض مزمنة...)"
                : "Notes (Allergies, chronic...)"}
            </label>
            <textarea
              id="patient-notes"
              name="notes"
              rows={3}
              value={formData.notes}
              onChange={handleChange}
            ></textarea>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-outline" onClick={onClose}>
              {isArabic ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? isArabic
                  ? "جاري الحفظ..."
                  : "Saving..."
                : isArabic
                  ? "حفظ المريض"
                  : "Save Patient"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
