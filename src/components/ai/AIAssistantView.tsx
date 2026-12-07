import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import {
  Brain,
  Sparkles,
  AlertTriangle,
  Printer,
  MessageCircle,
} from "lucide-react";
import "./AIAssistantView.css";

export const AIAssistantView: React.FC = () => {
  const { language, aiPrefillData, setAiPrefillData } = useApp();
  const isArabic = language === "ar";

  const [formData, setFormData] = useState({
    patient_name: "",
    age: "",
    gender: "male",
    chief_complaint: "",
    symptoms: "",
    physical_exam: "",
    xray_findings: "",
  });

  const [result, setResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (aiPrefillData) {
      setFormData({
        patient_name: aiPrefillData.patient_name || "",
        age: aiPrefillData.age?.toString() || "",
        gender: aiPrefillData.gender || "male",
        chief_complaint: aiPrefillData.chief_complaint || "",
        symptoms: aiPrefillData.symptoms || "",
        physical_exam: aiPrefillData.physical_exam || "",
        xray_findings: aiPrefillData.xray_findings || "",
      });
      setAiPrefillData(null);
      setTimeout(() => {
        const btn = document.getElementById("ai-submit-btn");
        if (btn) btn.click();
      }, 500);
    }
  }, [aiPrefillData, setAiPrefillData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await apiClient.post("/ai/analyze", {
        ...formData,
        age: parseInt(formData.age) || 0,
        language: language,
      });
      setResult(res.data);
    } catch (err: any) {
      const backendError = err.response?.data?.detail || err.message;
      setError(`Error: ${backendError}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsApp = () => {
    if (!result) return;
    // Format all sections into a single text message
    let message = `*تقرير المساعد الذكي - OmniClinic*\n\n`;
    message += `*اسم المريض:* ${formData.patient_name}\n`;
    message += `*العمر:* ${formData.age} | *النوع:* ${formData.gender === "male" ? "ذكر" : "أنثى"}\n\n`;

    Object.entries(result.sections).forEach(([key, value]) => {
      const title = key.replace(/_/g, " ").toUpperCase();
      message += `*${title}:*\n${value}\n\n`;
    });

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`, "_blank");
  };

  const renderSection = (title: string, content: string) => {
    if (!content) return null;
    return (
      <div className="ai-result-card">
        <h4>{title}</h4>
        <p style={{ whiteSpace: "pre-line" }}>{content}</p>
      </div>
    );
  };

  return (
    <div className="ai-container">
      <div className="ai-header no-print">
        <div>
          <h1 className="page-title">
            <Brain size={28} color="var(--color-primary)" />{" "}
            {isArabic ? "المساعد السريري الذكي" : "Clinical AI Assistant"}
          </h1>
          <p className="page-subtitle">
            {isArabic
              ? "تحليل الحالات وتقديم تشخيصات مقترحة بدعم الذكاء الاصطناعي"
              : "Analyze cases with AI support"}
          </p>
        </div>
      </div>

      <div className="ai-layout">
        {/* Form Section (Hidden on print) */}
        <div className="ai-form-section glass-panel no-print">
          <form onSubmit={handleSubmit} className="ai-form">
            <div className="form-row three-cols">
              <div className="form-group">
                <label>{isArabic ? "اسم المريض" : "Patient Name"}</label>
                <input
                  required
                  type="text"
                  value={formData.patient_name}
                  onChange={(e) =>
                    setFormData({ ...formData, patient_name: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>{isArabic ? "العمر" : "Age"}</label>
                <input
                  required
                  type="number"
                  value={formData.age}
                  onChange={(e) =>
                    setFormData({ ...formData, age: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>{isArabic ? "النوع" : "Gender"}</label>
                <select
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value })
                  }
                >
                  <option value="male">{isArabic ? "ذكر" : "Male"}</option>
                  <option value="female">{isArabic ? "أنثى" : "Female"}</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>{isArabic ? "الشكوى الرئيسية" : "Chief Complaint"}</label>
              <textarea
                required
                rows={2}
                value={formData.chief_complaint}
                onChange={(e) =>
                  setFormData({ ...formData, chief_complaint: e.target.value })
                }
              ></textarea>
            </div>

            <div className="form-group">
              <label>
                {isArabic
                  ? "الأعراض والفحص السريري"
                  : "Symptoms & Physical Exam"}
              </label>
              <textarea
                rows={3}
                value={formData.symptoms}
                onChange={(e) =>
                  setFormData({ ...formData, symptoms: e.target.value })
                }
              ></textarea>
            </div>

            <div className="form-group">
              <label>
                {isArabic
                  ? "نتائج الأشعة / التحاليل (إن وجدت)"
                  : "X-Ray / Labs (If any)"}
              </label>
              <textarea
                rows={2}
                value={formData.xray_findings}
                onChange={(e) =>
                  setFormData({ ...formData, xray_findings: e.target.value })
                }
              ></textarea>
            </div>

            <button
              id="ai-submit-btn"
              type="submit"
              className="btn-primary"
              disabled={isLoading}
              style={{ marginTop: "1rem", width: "100%" }}
            >
              <Sparkles size={18} />
              {isLoading
                ? isArabic
                  ? "جاري التحليل..."
                  : "Analyzing..."
                : isArabic
                  ? "تحليل الحالة بالذكاء الاصطناعي"
                  : "Analyze with AI"}
            </button>
            {error && <p className="text-red text-center mt-2">{error}</p>}
          </form>
        </div>

        {/* Results Section */}
        <div className="ai-results-section">
          {result ? (
            <>
              {/* Action Bar (Print & WhatsApp) */}
              <div className="ai-actions-bar no-print">
                <button className="btn-outline" onClick={handlePrint}>
                  <Printer size={18} />{" "}
                  {isArabic ? "طباعة التقرير" : "Print Report"}
                </button>
                <button
                  className="btn-outline"
                  onClick={handleWhatsApp}
                  style={{ color: "#25D366", borderColor: "#25D366" }}
                >
                  <MessageCircle size={18} />{" "}
                  {isArabic ? "إرسال واتساب" : "Send WhatsApp"}
                </button>
              </div>

              {/* Print Header (Only shows on print) */}
              <div className="print-only-header">
                <h1>OmniClinic AI Clinical Report</h1>
                <p>
                  Patient: {formData.patient_name} | Age: {formData.age} |
                  Gender: {formData.gender}
                </p>
                <hr />
              </div>

              <div className="ai-results-grid">
                {renderSection(
                  isArabic ? "ملخص الحالة" : "Clinical Summary",
                  result.sections.clinical_summary,
                )}
                {renderSection(
                  isArabic ? "التشخيصات المحتملة" : "Possible Diagnoses",
                  result.sections.possible_diagnoses,
                )}
                {renderSection(
                  isArabic ? "التشخيصات التفريقية" : "Differential Diagnoses",
                  result.sections.differential_diagnoses,
                )}
                {renderSection(
                  isArabic ? "الفحوصات المقترحة" : "Recommended Investigations",
                  result.sections.recommended_investigations,
                )}
                {renderSection(
                  isArabic ? "خطة العلاج" : "Treatment Considerations",
                  result.sections.treatment_considerations,
                )}

                {result.sections.red_flags && (
                  <div className="ai-result-card red-flag-card">
                    <h4>
                      <AlertTriangle size={16} />{" "}
                      {isArabic ? "علامات الخطر" : "Red Flags"}
                    </h4>
                    <p style={{ whiteSpace: "pre-line" }}>
                      {result.sections.red_flags}
                    </p>
                  </div>
                )}
                <div className="ai-disclaimer">{result.disclaimer}</div>
              </div>
            </>
          ) : (
            <div className="ai-empty-state glass-panel">
              <Brain
                size={64}
                color="var(--color-text-secondary)"
                opacity={0.3}
              />
              <p>
                {isArabic
                  ? "أدخل بيانات الحالة لعرض التحليل الذكي."
                  : "Enter case details to see AI analysis."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
