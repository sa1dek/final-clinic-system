import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { Search, Plus, Printer, FileDown, Eye, Trash2 } from "lucide-react";
import "./PatientsView.css";
import { NewPatientModal } from "./NewPatientModal";

interface Patient {
  id: string;
  code: string;
  first_name: string;
  last_name: string;
  phone: string;
  gender: string;
  dob: string;
  blood_type: string;
  emergency_contact?: string | null;
  notes: string;
  medical_history?: Record<string, unknown>;
}

export const PatientsView: React.FC = () => {
  // Destructure the navigation functions from context
  const { language, setSelectedPatientId, setCurrentTab } = useApp();
  const isArabic = language === "ar";
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchPatients = async () => {
    try {
      const res = await apiClient.get("/patients/");
      setPatients(res.data);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleDelete = async (id: string) => {
    if (
      window.confirm(
        isArabic ? "هل أنت متأكد من حذف هذا المريض؟" : "Are you sure?",
      )
    ) {
      await apiClient.delete(`/patients/${id}`);
      fetchPatients();
    }
  };

  const filteredPatients = patients.filter(
    (p) => {
      const term = searchTerm.trim().toLocaleLowerCase();
      return !term || [p.first_name, p.last_name, p.code, p.phone || ""]
        .some((value) => value.toLocaleLowerCase().includes(term));
    },
  );

  return (
    <div className="patients-container">
      {/* Header */}
      <div className="patients-header">
        <div>
          <h1 className="page-title">
            {isArabic ? "سجل المرضى" : "Patients Record"}
          </h1>
          <p className="page-subtitle">
            {isArabic
              ? `إجمالي المرضى المسجلين: ${patients.length}`
              : `Total registered: ${patients.length}`}
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn-outline" onClick={() => window.print()}>
            <Printer size={18} /> {isArabic ? "طباعة" : "Print"}
          </button>
          <button className="btn-outline">
            <FileDown size={18} /> {isArabic ? "تصدير" : "Export"}
          </button>
          <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={18} />{" "}
            {isArabic ? "إضافة مريض جديد" : "Add New Patient"}
          </button>
        </div>
      </div>

      <section className="patients-print-view" aria-label={isArabic ? "نسخة الطباعة الكاملة لسجل المرضى" : "Full patient register print view"}>
        <h1>{isArabic ? "سجل المرضى الكامل" : "Complete Patient Register"}</h1>
        <p>{isArabic ? `عدد المرضى: ${patients.length}` : `Patients: ${patients.length}`}</p>
        <table>
          <thead><tr>
            <th>{isArabic ? "الكود" : "Code"}</th><th>{isArabic ? "اسم المريض" : "Patient"}</th><th>{isArabic ? "الهاتف" : "Phone"}</th><th>{isArabic ? "تاريخ الميلاد" : "Date of birth"}</th><th>{isArabic ? "النوع" : "Gender"}</th><th>{isArabic ? "فصيلة الدم" : "Blood type"}</th><th>{isArabic ? "جهة الطوارئ" : "Emergency contact"}</th><th>{isArabic ? "الملاحظات" : "Notes"}</th><th>{isArabic ? "التاريخ الطبي" : "Medical history"}</th>
          </tr></thead>
          <tbody>{patients.map((patient) => <tr key={patient.id}>
            <td>{patient.code}</td><td>{patient.first_name} {patient.last_name}</td><td dir="ltr">{patient.phone || "—"}</td><td>{patient.dob || "—"}</td><td>{patient.gender || "—"}</td><td>{patient.blood_type || "—"}</td><td>{patient.emergency_contact || "—"}</td><td>{patient.notes || "—"}</td><td><pre>{JSON.stringify(patient.medical_history || {}, null, 2)}</pre></td>
          </tr>)}</tbody>
        </table>
      </section>

      {/* Filters & Search */}
      <div className="patients-filters">
        <div className="search-bar">
          <Search size={18} color="#A0AEC0" />
          <input
            type="text"
              aria-label={isArabic ? "البحث عن مريض بالاسم أو الهاتف أو الكود" : "Search patients by name, phone or code"}
            placeholder={
              isArabic
                ? "بحث بالاسم، الهاتف، أو كود المريض..."
                : "Search by name, phone, or code..."
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="table-card">
        <table className="patients-table">
          <thead>
            <tr>
              <th>{isArabic ? "كود المريض" : "Code"}</th>
              <th>{isArabic ? "اسم المريض" : "Name"}</th>
              <th>{isArabic ? "رقم الهاتف" : "Phone"}</th>
              <th>{isArabic ? "النوع" : "Gender"}</th>
              <th>{isArabic ? "فصيلة الدم" : "Blood Type"}</th>
              <th>{isArabic ? "تنبيهات" : "Alerts"}</th>
              <th>{isArabic ? "الإجراءات" : "Actions"}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="text-center">
                  {isArabic ? "جاري التحميل..." : "Loading..."}
                </td>
              </tr>
            ) : filteredPatients.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center">
                  {loadError
                    ? (isArabic ? "تعذر تحميل المرضى. تحقق من الاتصال ثم أعد تحميل الصفحة." : "Could not load patients. Check your connection and reload.")
                    : (isArabic ? "لا يوجد مرضى." : "No patients found.")}
                </td>
              </tr>
            ) : (
              filteredPatients.map((patient) => (
                <tr key={patient.id}>
                  <td className="font-bold text-teal">{patient.code}</td>
                  <td>
                    <div className="patient-name">
                      {patient.first_name} {patient.last_name}
                    </div>
                  </td>
                  <td dir="ltr" className="text-right">
                    {patient.phone || "-"}
                  </td>
                  <td>
                    {patient.gender === "male"
                      ? "ذكر"
                      : patient.gender === "female"
                        ? "أنثى"
                        : "-"}
                  </td>
                  <td>{patient.blood_type || "-"}</td>
                  <td>
                    {patient.notes && (
                      <span className="badge-warning">
                        {patient.notes.slice(0, 20)}...
                      </span>
                    )}
                  </td>
                  <td>
                    <div className="table-actions">
                      {/* The missing part: Navigate to PatientDetailView */}
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={isArabic ? `فتح ملف ${patient.first_name} ${patient.last_name}` : `Open ${patient.first_name} ${patient.last_name}`}
                        onClick={() => {
                          setSelectedPatientId(patient.id);
                          setCurrentTab("patient-detail");
                        }}
                      >
                        <Eye size={18} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn text-red"
                        aria-label={isArabic ? `حذف ${patient.first_name} ${patient.last_name}` : `Delete ${patient.first_name} ${patient.last_name}`}
                        onClick={() => handleDelete(patient.id)}
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <NewPatientModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onPatientAdded={fetchPatients}
      />
    </div>
  );
};
