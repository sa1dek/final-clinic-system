import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./NewExpenseModal.css";

const getLocalDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

interface NewExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExpenseAdded: () => void;
}

export const NewExpenseModal: React.FC<NewExpenseModalProps> = ({
  isOpen,
  onClose,
  onExpenseAdded,
}) => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [employees, setEmployees] = useState<{ id: string; name: string }[]>([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [employeeLoadError, setEmployeeLoadError] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    category: "supplies",
    amount: "",
    date: getLocalDate(),
    description: "",
    employee_id: "",
  });

  const loadEmployees = React.useCallback(async (signal?: AbortSignal) => {
    setIsLoadingEmployees(true);
    setEmployeeLoadError(false);
    try {
      const response = await apiClient.get("/expenses/employees", { signal });
      if (!signal?.aborted) setEmployees(response.data);
    } catch (error) {
      if (signal?.aborted) return;
      console.error("Failed to load active employees", error);
      setEmployees([]);
      setEmployeeLoadError(true);
    } finally {
      if (!signal?.aborted) setIsLoadingEmployees(false);
    }
  }, []);

  React.useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    void loadEmployees(controller.signal);
    return () => controller.abort();
  }, [isOpen, loadEmployees]);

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
      await apiClient.post("/expenses/", {
        ...formData,
        amount: parseFloat(formData.amount),
      });
      onExpenseAdded();
      onClose();
      setFormData({
        name: "",
        category: "supplies",
        amount: "",
        date: getLocalDate(),
        description: "",
        employee_id: "",
      });
    } catch (error) {
      console.error("Failed to add expense", error);
      alert(isArabic ? "حدث خطأ أثناء الحفظ" : "Error saving expense");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{isArabic ? "تسجيل مصروف جديد" : "Record New Expense"}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "اسم المصروف" : "Expense Name"} *</label>
              <input
                required
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder={
                  isArabic ? "مثال: إيجار العيادة" : "e.g., Clinic Rent"
                }
              />
            </div>
            <div className="form-group">
              <label>{isArabic ? "التصنيف" : "Category"}</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
              >
                <option value="supplies">
                  {isArabic ? "مستلزمات طبية" : "Supplies"}
                </option>
                <option value="rent">{isArabic ? "إيجار" : "Rent"}</option>
                <option value="utilities">
                  {isArabic ? "كهرباء ومياه وإنترنت" : "Utilities"}
                </option>
                <option value="salaries">
                  {isArabic ? "رواتب" : "Salaries"}
                </option>
                <option value="maintenance">
                  {isArabic ? "صيانة" : "Maintenance"}
                </option>
                <option value="other">{isArabic ? "أخرى" : "Other"}</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="expense-employee">{isArabic ? "الموظف الذي أضاف المصروف" : "Employee recording this expense"} *</label>
            <select id="expense-employee" required name="employee_id" value={formData.employee_id} onChange={handleChange}>
            <option value="">{isLoadingEmployees ? (isArabic ? "جاري تحميل الموظفين…" : "Loading employees…") : (isArabic ? "اختر الموظف" : "Select employee")}</option>
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
            </select>
            {employeeLoadError ? <small className="expense-form-error" role="alert">{isArabic ? "تعذر تحميل الموظفين." : "Could not load employees."} <button type="button" className="inline-retry" onClick={() => void loadEmployees()}>{isArabic ? "أعد المحاولة" : "Retry"}</button></small> : !isLoadingEmployees && employees.length === 0 && <small role="status">{isArabic ? "لا يوجد موظفون نشطون. أضف موظفًا أولاً." : "No active employees. Add an employee first."}</small>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "المبلغ" : "Amount"} *</label>
              <input
                required
                type="number"
                step="0.01"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>{isArabic ? "التاريخ" : "Date"} *</label>
              <input
                required
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label>{isArabic ? "ملاحظات" : "Description"}</label>
            <textarea
              name="description"
              rows={2}
              value={formData.description}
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
              disabled={isSubmitting || isLoadingEmployees || employeeLoadError || employees.length === 0}
            >
              {isSubmitting
                ? isArabic
                  ? "جاري الحفظ..."
                  : "Saving..."
                : isArabic
                  ? "حفظ المصروف"
                  : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
