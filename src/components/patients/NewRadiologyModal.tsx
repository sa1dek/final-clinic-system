import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./NewPatientModal.css";

export const NewRadiologyModal = ({
  isOpen,
  onClose,
  patientId,
  onAdded,
}: any) => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [formData, setFormData] = useState({
    imaging_type: "X-Ray",
    body_part: "",
    findings: "",
  });
  const [file, setFile] = useState<File | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const data = new FormData();
    data.append("patient_id", patientId);
    data.append("imaging_type", formData.imaging_type);
    data.append("body_part", formData.body_part);
    if (formData.findings) data.append("findings", formData.findings);
    if (file) data.append("file", file);

    try {
      await apiClient.post("/radiology/", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onAdded();
      onClose();
      setFormData({ imaging_type: "X-Ray", body_part: "", findings: "" });
      setFile(null);
    } catch (error) {
      alert(isArabic ? "حدث خطأ أثناء الحفظ" : "Error saving");
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{isArabic ? "إضافة أشعة / تصوير" : "Add Imaging"}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "نوع الأشعة" : "Imaging Type"}</label>
              <select
                value={formData.imaging_type}
                onChange={(e) =>
                  setFormData({ ...formData, imaging_type: e.target.value })
                }
              >
                <option value="X-Ray">X-Ray</option>
                <option value="MRI">MRI</option>
                <option value="CT Scan">CT Scan</option>
                <option value="Ultrasound">Ultrasound</option>
                <option value="Lab Results">Lab Results (تحاليل)</option>
              </select>
            </div>
            <div className="form-group">
              <label>{isArabic ? "المنطقة المصورة" : "Body Part"}</label>
              <input
                required
                type="text"
                value={formData.body_part}
                onChange={(e) =>
                  setFormData({ ...formData, body_part: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-group">
            <label>
              {isArabic ? "النتائج / الملاحظات" : "Findings / Notes"}
            </label>
            <textarea
              rows={3}
              value={formData.findings}
              onChange={(e) =>
                setFormData({ ...formData, findings: e.target.value })
              }
            ></textarea>
          </div>

          {/* File Upload Input */}
          <div className="form-group">
            <label>
              {isArabic
                ? "رفع صورة الأشعة (اختياري)"
                : "Upload Image (Optional)"}
            </label>
            <input
              type="file"
              onChange={(e) =>
                setFile(e.target.files ? e.target.files[0] : null)
              }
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
