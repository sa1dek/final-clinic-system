import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import { AuthenticatedImage } from "../common/AuthenticatedImage";
import apiClient from "../../api/client";
import {
  ArrowRight,
  FileText,
  Activity,
  Image as ImageIcon,
  Stethoscope,
  Edit2,
  AlertTriangle,
  Plus,
  Brain,
} from "lucide-react";
import { EditMedicalHistoryModal } from "./EditMedicalHistoryModal";
import { NewVisitModal } from "../visits/NewVisitModal";
import { NewRadiologyModal } from "./NewRadiologyModal";
import "./PatientDetailView.css";

export const PatientDetailView: React.FC = () => {
  const { language, selectedPatientId, setCurrentTab, setAiPrefillData } =
    useApp();
  const isArabic = language === "ar";

  const [patient, setPatient] = useState<any>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [radiology, setRadiology] = useState<any[]>([]);
  const [surgeries, setSurgeries] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<
    "medical" | "visits" | "radiology" | "surgeries"
  >("medical");

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [isRadiologyModalOpen, setIsRadiologyModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const fetchPatientData = async () => {
    if (!selectedPatientId) {
      setPatient(null);
      setIsLoading(false);
      setLoadError(true);
      return;
    }
    setIsLoading(true);
    setLoadError(false);
    try {
      const patRes = await apiClient.get(`/patients/${selectedPatientId}`);
      setPatient(patRes.data);
      const results = await Promise.allSettled([
        apiClient.get(`/visits/?patient_id=${selectedPatientId}`),
        apiClient.get(`/radiology/patient/${selectedPatientId}`),
        apiClient.get(`/surgeries/?patient_id=${selectedPatientId}`),
      ]);
      setVisits(results[0].status === "fulfilled" ? results[0].value.data : []);
      setRadiology(results[1].status === "fulfilled" ? results[1].value.data : []);
      setSurgeries(results[2].status === "fulfilled" ? results[2].value.data : []);
    } catch (error) {
      console.error(error);
      setPatient(null);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientData();
  }, [selectedPatientId]);

  // Prepare data and navigate to AI
  const handleAskAI = (visit: any) => {
    setAiPrefillData({
      patient_name: `${patient.first_name} ${patient.last_name}`,
      age: patient.dob
        ? new Date().getFullYear() - new Date(patient.dob).getFullYear()
        : null,
      gender: patient.gender || "",
      chief_complaint: visit.chief_complaint || "",
      symptoms: visit.symptoms || "",
      physical_exam: visit.physical_exam || "",
      xray_findings: "",
    });
    setCurrentTab("ai");
  };

  if (isLoading)
    return (
      <div className="text-center" style={{ padding: "2rem" }}>
        {isArabic ? "جاري التحميل..." : "Loading..."}
      </div>
    );
  if (!patient)
    return (
      <div className="text-center" style={{ padding: "2rem" }}>
        <p>{loadError
          ? (isArabic ? "تعذر تحميل ملف المريض. ربما لا تملك الصلاحية أو أن المريض غير موجود." : "Could not load this patient. You may not have access, or the patient no longer exists.")
          : (isArabic ? "المريض غير موجود." : "Patient not found.")}</p>
        <button className="back-btn" onClick={() => setCurrentTab("patients")}>
          {isArabic ? "العودة لسجل المرضى" : "Back to Patients"}
        </button>
      </div>
    );

  const history = patient.medical_history || {};

  // Merge all records for the Timeline
  const timeline = [
    ...visits.map((v) => ({ type: "visit", date: v.visit_date, data: v })),
    ...radiology.map((r) => ({
      type: "radiology",
      date: r.created_at.split("T")[0],
      data: r,
    })),
    ...surgeries.map((s) => ({
      type: "surgery",
      date: s.surgery_date,
      data: s,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="patient-detail-container">
      <button className="back-btn" onClick={() => setCurrentTab("patients")}>
        <ArrowRight size={20} />{" "}
        {isArabic ? "العودة لسجل المرضى" : "Back to Patients"}
      </button>

      <div className="patient-header-card">
        <div className="header-top">
          <div className="patient-title">
            <h1>
              {patient.first_name} {patient.last_name}
            </h1>
            <span className="patient-code-badge">{patient.code}</span>
          </div>
          <div className="patient-basic-info">
            <span>
              {isArabic ? "النوع:" : "Gender:"}{" "}
              {patient.gender === "male" ? "ذكر" : patient.gender === "female" ? "أنثى" : "-"}
            </span>
            <span>
              {isArabic ? "فصيلة الدم:" : "Blood:"} {patient.blood_type || "-"}
            </span>
          </div>
        </div>

        {history.allergies && (
          <div
            className="allergy-warning"
            style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
          >
            <AlertTriangle size={18} /> {isArabic ? "حساسية من:" : "Allergy:"}{" "}
            {history.allergies}
          </div>
        )}

        <div className="patient-actions">
          <button
            className="btn-primary"
            onClick={() => setIsVisitModalOpen(true)}
          >
            <Plus size={16} /> {isArabic ? "تسجيل كشف طبي" : "New Visit"}
          </button>
          <button
            className="btn-outline"
            onClick={() => setIsRadiologyModalOpen(true)}
          >
            <Plus size={16} />{" "}
            {isArabic ? "إضافة أشعة / تحاليل" : "Add Imaging / Labs"}
          </button>
        </div>
      </div>

      <div className="patient-tabs">
        <button
          className={activeTab === "medical" ? "active" : ""}
          onClick={() => setActiveTab("medical")}
        >
          <FileText size={18} /> {isArabic ? "الملف الطبي" : "Medical Profile"}
        </button>
        <button
          className={activeTab === "visits" ? "active" : ""}
          onClick={() => setActiveTab("visits")}
        >
          <Activity size={18} /> {isArabic ? "الزيارات" : "Visits"} (
          {visits.length})
        </button>
        <button
          className={activeTab === "radiology" ? "active" : ""}
          onClick={() => setActiveTab("radiology")}
        >
          <ImageIcon size={18} /> {isArabic ? "الأشعة" : "Radiology"} (
          {radiology.length})
        </button>
        <button
          className={activeTab === "surgeries" ? "active" : ""}
          onClick={() => setActiveTab("surgeries")}
        >
          <Stethoscope size={18} /> {isArabic ? "العمليات" : "Surgeries"} (
          {surgeries.length})
        </button>
      </div>

      <div className="tab-content">
        {/* 1. MEDICAL PROFILE & TIMELINE */}
        {activeTab === "medical" && (
          <div className="medical-timeline-container">
            <div className="section-header" style={{ marginBottom: "2rem" }}>
              <h3>
                <FileText
                  size={20}
                  style={{ display: "inline", verticalAlign: "middle" }}
                />{" "}
                {isArabic ? "الخط الزمني للملف الطبي" : "Medical Timeline"}
              </h3>
              <button
                className="btn-outline"
                onClick={() => setIsEditModalOpen(true)}
              >
                <Edit2 size={16} />{" "}
                {isArabic ? "تعديل التاريخ المرضي" : "Edit History"}
              </button>
            </div>

            <div className="timeline-wrapper">
              {timeline.length === 0 ? (
                <p className="empty-msg">
                  {isArabic
                    ? "لا يوجد سجل طبي بعد."
                    : "No medical history yet."}
                </p>
              ) : (
                timeline.map((item, index) => (
                  <div
                    className="timeline-item"
                    key={`${item.type}-${item.data.id}`}
                  >
                    <div className="timeline-date">{item.date}</div>
                    <div className="timeline-content">
                      {item.type === "visit" && (
                        <div className="timeline-card visit-card">
                          <h4>
                            <Activity size={16} />{" "}
                            {isArabic ? "كشف طبي" : "Clinical Visit"}
                          </h4>
                          <div className="timeline-details">
                            <p>
                              <strong>
                                {isArabic ? "الشكوى:" : "Complaint:"}
                              </strong>{" "}
                              {item.data.chief_complaint}
                            </p>
                            {item.data.symptoms && (
                              <p>
                                <strong>
                                  {isArabic ? "الأعراض:" : "Symptoms:"}
                                </strong>{" "}
                                {item.data.symptoms}
                              </p>
                            )}
                            {item.data.physical_exam && (
                              <p>
                                <strong>
                                  {isArabic ? "الفحص السريري:" : "Exam:"}
                                </strong>{" "}
                                {item.data.physical_exam}
                              </p>
                            )}
                            {item.data.treatment && (
                              <p>
                                <strong>
                                  {isArabic ? "الخطة العلاجية:" : "Treatment:"}
                                </strong>{" "}
                                {item.data.treatment}
                              </p>
                            )}
                            <p>
                              <strong>{isArabic ? "التكلفة:" : "Cost:"}</strong>{" "}
                              <span className="text-teal font-bold">
                                {item.data.cost} EGP
                              </span>
                            </p>
                          </div>
                          <div
                            style={{
                              marginTop: "1rem",
                              borderTop: "1px solid #E2E8F0",
                              paddingTop: "1rem",
                            }}
                          >
                            <button
                              className="btn-primary"
                              style={{
                                width: "100%",
                                justifyContent: "center",
                              }}
                              onClick={() => handleAskAI(item.data)}
                            >
                              <Brain size={18} />{" "}
                              {isArabic
                                ? "تحليل هذا الكشف بالذكاء الاصطناعي"
                                : "Analyze with AI"}
                            </button>
                          </div>
                        </div>
                      )}

                      {item.type === "radiology" && (
                        <div className="timeline-card radiology-card">
                          <h4>
                            <ImageIcon size={16} /> {item.data.imaging_type} -{" "}
                            {item.data.body_part}
                          </h4>
                          <p>{item.data.findings || "لا توجد نتائج مسجلة."}</p>
                          {item.data.image_url && (
                            <AuthenticatedImage
                              src={item.data.image_url}
                              alt="Radiology"
                              style={{
                                width: "100%",
                                maxHeight: "200px",
                                objectFit: "contain",
                                marginTop: "0.5rem",
                                borderRadius: "8px",
                                border: "1px solid #E2E8F0",
                              }}
                            />
                          )}
                        </div>
                      )}

                      {item.type === "surgery" && (
                        <div className="timeline-card surgery-card">
                          <h4>
                            <Stethoscope size={16} /> {item.data.surgery_type}
                          </h4>
                          <p>{item.data.hospital}</p>
                          <span
                            className={`status-badge ${item.data.status === "completed" ? "bg-green" : "bg-blue"}`}
                          >
                            {item.data.status === "completed"
                              ? "تمت"
                              : "مجدولة"}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 2. VISITS TAB (Restored) */}
        {activeTab === "visits" && (
          <div className="visits-tab-list">
            {visits.length === 0 ? (
              <p className="empty-msg">
                {isArabic ? "لا توجد كشوفات." : "No visits."}
              </p>
            ) : (
              visits.map((v) => (
                <div className="visit-item-card" key={v.id}>
                  <div className="visit-header">
                    <span className="visit-date">{v.visit_date}</span>
                    <span className="visit-cost">{v.cost} EGP</span>
                  </div>
                  <p>
                    <strong>الشكوى:</strong> {v.chief_complaint}
                  </p>
                  {v.treatment && (
                    <p>
                      <strong>العلاج:</strong> {v.treatment}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* 3. RADIOLOGY TAB (Restored) */}
        {activeTab === "radiology" && (
          <div className="radiology-grid">
            {radiology.length === 0 ? (
              <p className="empty-msg">
                {isArabic ? "لا توجد أشعة." : "No imaging."}
              </p>
            ) : (
              radiology.map((r) => (
                <div className="radiology-card" key={r.id}>
                  <div className="img-placeholder">
                    {r.image_url ? (
                      <AuthenticatedImage
                        src={r.image_url}
                        alt="Radiology"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <ImageIcon size={40} color="#A0AEC0" />
                    )}
                  </div>
                  <div className="radiology-info">
                    <h4>
                      {r.imaging_type} - {r.body_part}
                    </h4>
                    <p>{r.findings || "لا توجد نتائج."}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 4. SURGERIES TAB (Restored) */}
        {activeTab === "surgeries" && (
          <div className="surgeries-grid">
            {surgeries.length === 0 ? (
              <p className="empty-msg">
                {isArabic ? "لا توجد عمليات." : "No surgeries."}
              </p>
            ) : (
              surgeries.map((s) => (
                <div className="surgery-card-mini" key={s.id}>
                  <h4>{s.surgery_type}</h4>
                  <p>
                    {s.surgery_date} | {s.hospital}
                  </p>
                  <span
                    className={`status-badge ${s.status === "completed" ? "bg-green" : "bg-blue"}`}
                  >
                    {s.status === "completed" ? "تمت" : "مجدولة"}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <EditMedicalHistoryModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        patient={patient}
        onUpdate={fetchPatientData}
      />
      <NewVisitModal
        isOpen={isVisitModalOpen}
        onClose={() => setIsVisitModalOpen(false)}
        onVisitAdded={fetchPatientData}
        defaultPatientId={patient.id}
      />
      <NewRadiologyModal
        isOpen={isRadiologyModalOpen}
        onClose={() => setIsRadiologyModalOpen(false)}
        patientId={patient.id}
        onAdded={fetchPatientData}
      />
    </div>
  );
};
