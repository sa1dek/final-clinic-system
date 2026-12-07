import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./NewEmployeeModal.css";

interface Employee {
  id: string;
  name: string;
  job: string;
  phone: string | null; 
  address: string | null;
  salary: number;
  payday: number;
  hire_date: string;
  role_id: string | null;
}

interface NewEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEmployeeAdded: () => void;
  employeeToEdit?: Employee | null;
}

export const NewEmployeeModal: React.FC<NewEmployeeModalProps> = ({
  isOpen,
  onClose,
  onEmployeeAdded,
  employeeToEdit,
}) => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [roles, setRoles] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: "",
    job: "",
    phone: "",
    address: "",
    salary: "",
    payday: "1",
    hire_date: new Date().toISOString().split("T")[0],
    role_id: "",
  });

  useEffect(() => {
    if (isOpen) {
      // Fetch roles
      apiClient
        .get("/roles/")
        .then((res) => {
          setRoles(res.data);
          // If editing, set the current role, otherwise pick the first one
          if (employeeToEdit) {
            setFormData({
              name: employeeToEdit.name,
              job: employeeToEdit.job,
              phone: employeeToEdit.phone || "",
              address: employeeToEdit.address || "",
              salary: employeeToEdit.salary.toString(),
              payday: employeeToEdit.payday.toString(),
              hire_date: employeeToEdit.hire_date.split("T")[0],
              role_id: employeeToEdit.role_id || "",
            });
          } else {
            setFormData({
              name: "",
              job: "",
              phone: "",
              address: "",
              salary: "",
              payday: "1",
              hire_date: new Date().toISOString().split("T")[0],
              role_id: res.data[0]?.id || "",
            });
          }
        })
        .catch((err) => console.error("Failed to load roles", err));
    }
  }, [isOpen, employeeToEdit]);

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        salary: parseFloat(formData.salary),
        payday: parseInt(formData.payday),
        role_id: formData.role_id || null,
      };

      if (employeeToEdit) {
        // Edit mode
        await apiClient.patch(`/employees/${employeeToEdit.id}`, payload);
      } else {
        // Create mode
        await apiClient.post("/employees/", payload);
      }

      onEmployeeAdded();
      onClose();
    } catch (error) {
      console.error("Failed to save employee", error);
      alert(isArabic ? "حدث خطأ أثناء الحفظ" : "Error saving employee");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>
            {employeeToEdit
              ? isArabic
                ? "تعديل بيانات الموظف"
                : "Edit Employee"
              : isArabic
                ? "إضافة موظف جديد"
                : "Add New Employee"}
          </h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "اسم الموظف" : "Name"} *</label>
              <input
                required
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>{isArabic ? "الوظيفة" : "Job Title"} *</label>
              <input
                required
                type="text"
                name="job"
                value={formData.job}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "رقم الهاتف" : "Phone"}</label>
              <input
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>{isArabic ? "العنوان" : "Address"}</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "الراتب الأساسي" : "Base Salary"} *</label>
              <input
                required
                type="number"
                step="0.01"
                name="salary"
                value={formData.salary}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>{isArabic ? "يوم القبض (1-31)" : "Payday (1-31)"} *</label>
              <select
                name="payday"
                value={formData.payday}
                onChange={handleChange}
              >
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{isArabic ? "تاريخ التعيين" : "Hire Date"} *</label>
              <input
                required
                type="date"
                name="hire_date"
                value={formData.hire_date}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>
                {isArabic ? "الصلاحية / الدور" : "Role / Permission"} *
              </label>
              <select
                required
                name="role_id"
                value={formData.role_id}
                onChange={handleChange}
              >
                <option value="" disabled>
                  {isArabic ? "اختر الدور" : "Select Role"}
                </option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-outline" onClick={onClose}>
              {isArabic ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting || roles.length === 0}
            >
              {isSubmitting
                ? isArabic
                  ? "جاري الحفظ..."
                  : "Saving..."
                : isArabic
                  ? "حفظ"
                  : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
