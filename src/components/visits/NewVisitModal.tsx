import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./NewVisitModal.css";

const getLocalDate = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

const getLocalTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
};

interface NewVisitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVisitAdded: () => void;
  defaultPatientId?: string;
}

export const NewVisitModal: React.FC<NewVisitModalProps> = ({
  isOpen,
  onClose,
  onVisitAdded,
  defaultPatientId,
}) => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    patient_id: "",
    visit_date: getLocalDate(),
    visit_time: getLocalTime(),
    chief_complaint: "",
    symptoms: "",
    treatment: "",
    cost: "",
    initial_payment: "",
    queue_status: "scheduled",
  });

  useEffect(() => {
    if (isOpen) {
      // Fetch patients
      apiClient.get("/patients/").then((res) => {
        setPatients(res.data);
        if (defaultPatientId) {
          setFormData((prev) => ({ ...prev, patient_id: defaultPatientId }));
        } else if (res.data.length > 0) {
          setFormData((prev) => ({ ...prev, patient_id: res.data[0].id }));
        }
      }).catch((error) => {
        console.error("Could not fetch patients", error);
        setPatients([]);
      });

      // Fetch default consultation fee from tenant settings
      apiClient
        .get("/tenants/profile")
        .then((res) => {
          const fee = res.data.settings?.consultation_fee;
          if (fee !== undefined && fee !== null) {
            setFormData((prev) => prev.cost === "" ? ({ ...prev, cost: String(fee) }) : prev);
          }
        })
        .catch((err) => console.error("Could not fetch settings", err));
    }
  }, [isOpen, defaultPatientId]);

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
      await apiClient.post("/visits/", {
        ...formData,
        cost: Number(formData.cost || 0),
        initial_payment: Number(formData.initial_payment || 0),
      });
      onVisitAdded();
      onClose();
      setFormData({
        patient_id: "",
        visit_date: getLocalDate(),
        visit_time: getLocalTime(),
        chief_complaint: "",
        symptoms: "",
        treatment: "",
        cost: "",
        initial_payment: "",
        queue_status: "scheduled",
      });
    } catch (error) {
      console.error("Failed to add visit", error);
      alert(isArabic ? "حدث خطأ أثناء الحفظ" : "Error saving visit");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{isArabic ? "إضافة موعد / زيارة" : "Add Appointment / Visit"}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="visit-patient">{isArabic ? "المريض" : "Patient"} *</label>
              <select
                id="visit-patient"
                required
                name="patient_id"
                value={formData.patient_id}
                onChange={handleChange}
              >
                <option value="" disabled>
                  {isArabic ? "اختر المريض" : "Select Patient"}
                </option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.first_name} {p.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="visit-date">{isArabic ? "تاريخ الزيارة" : "Visit Date"} *</label>
              <input
                id="visit-date"
                required
                type="date"
                name="visit_date"
                value={formData.visit_date}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="visit-time">{isArabic ? "وقت الزيارة" : "Visit Time"} *</label>
              <input id="visit-time" required type="time" name="visit_time" value={formData.visit_time} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="visit-status">{isArabic ? "الحالة عند التسجيل" : "Initial Status"}</label>
              <select id="visit-status" name="queue_status" value={formData.queue_status} onChange={handleChange}>
                <option value="scheduled">{isArabic ? "محجوز ولم يصل" : "Scheduled"}</option>
                <option value="waiting">{isArabic ? "حضر وينتظر" : "Arrived / Waiting"}</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="visit-complaint">{isArabic ? "الشكوى الرئيسية" : "Chief Complaint"} *</label>
            <textarea
              id="visit-complaint"
              required
              name="chief_complaint"
              rows={2}
              value={formData.chief_complaint}
              onChange={handleChange}
            ></textarea>
          </div>

          <div className="form-group">
            <label htmlFor="visit-treatment">
              {isArabic ? "التشخيص والخطة العلاجية" : "Treatment Plan"}
            </label>
            <textarea
              id="visit-treatment"
              name="treatment"
              rows={3}
              value={formData.treatment}
              onChange={handleChange}
            ></textarea>
          </div>

          <div className="form-group">
            <label htmlFor="visit-cost">{isArabic ? "التكلفة" : "Cost"}</label>
            <input
              id="visit-cost"
              type="number"
              name="cost"
              min="0"
              step="0.01"
              value={formData.cost}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="visit-payment">{isArabic ? "المبلغ المحصل الآن" : "Amount Received Now"}</label>
            <input id="visit-payment" type="number" name="initial_payment" min="0" max={formData.cost || undefined} step="0.01" value={formData.initial_payment} onChange={handleChange} />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-outline" onClick={onClose}>
              {isArabic ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting || patients.length === 0}
            >
              {isSubmitting
                ? isArabic
                  ? "جاري الحفظ..."
                  : "Saving..."
                : isArabic
                  ? "حفظ الكشف"
                  : "Save Visit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
