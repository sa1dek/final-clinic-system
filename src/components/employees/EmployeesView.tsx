import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { Plus, Wallet, Phone, Trash2, Shield, Edit2 } from "lucide-react";
import { NewEmployeeModal } from "./NewEmployeeModal";
import "./EmployeesView.css";

interface Employee {
  id: string;
  name: string;
  job: string;
  phone: string;
  address: string | null;
  salary: number;
  payday: number;
  hire_date: string;
  status: string;
  role_id: string | null;
  role: { id: string; name: string } | null;
}

export const EmployeesView: React.FC = () => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const fetchEmployees = async () => {
    try {
      const res = await apiClient.get("/employees/");
      setEmployees(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleDelete = async (id: string) => {
    if (
      window.confirm(
        isArabic ? "هل أنت متأكد من حذف هذا الموظف؟" : "Are you sure?",
      )
    ) {
      await apiClient.post(`/employees/bulk-delete`, { employee_ids: [id] });
      fetchEmployees();
    }
  };

  // Open modal in Edit mode
  const handleEditClick = (emp: Employee) => {
    setEditingEmployee(emp);
    setIsModalOpen(true);
  };

  // Open modal in Create mode
  const handleAddClick = () => {
    setEditingEmployee(null);
    setIsModalOpen(true);
  };

  const calculateCurrentMonthSalary = (
    baseSalary: number,
    hireDateStr: string,
  ) => {
    const today = new Date();
    const hireDate = new Date(hireDateStr);
    if (
      hireDate.getMonth() !== today.getMonth() ||
      hireDate.getFullYear() !== today.getFullYear()
    )
      return baseSalary;
    const daysInMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0,
    ).getDate();
    const daysWorked = daysInMonth - hireDate.getDate() + 1;
    return Math.round((baseSalary / daysInMonth) * daysWorked);
  };

  const totalMonthlySalaries = employees.reduce(
    (sum, emp) => sum + Number(emp.salary),
    0,
  );

  return (
    <div className="employees-container">
      <div className="employees-header">
        <div>
          <h1 className="page-title">
            {isArabic ? "الموظفون والرواتب" : "Employees & Payroll"}
          </h1>
          <p className="page-subtitle">
            {isArabic
              ? `إجمالي كادر العيادة: ${employees.length} موظف`
              : `Total Staff: ${employees.length}`}
          </p>
        </div>
        {/* Use handleAddClick here */}
        <button className="btn-primary" onClick={handleAddClick}>
          <Plus size={18} /> {isArabic ? "إضافة موظف جديد" : "Add Employee"}
        </button>
      </div>

      <div className="summary-card">
        <div className="summary-icon">
          <Wallet size={24} color="#3F9C91" />
        </div>
        <div className="summary-details">
          <p>
            {isArabic
              ? "إجمالي الرواتب الشهرية (الأساسي)"
              : "Total Monthly Salaries (Base)"}
          </p>
          <h2>{totalMonthlySalaries.toLocaleString("en-EG")} ج.م</h2>
        </div>
      </div>

      <div className="employees-grid">
        {isLoading ? (
          <p className="text-center">
            {isArabic ? "جاري التحميل..." : "Loading..."}
          </p>
        ) : employees.length === 0 ? (
          <div className="empty-state-card">
            <p>{isArabic ? "لا يوجد موظفين مسجلين." : "No employees found."}</p>
          </div>
        ) : (
          employees.map((emp) => {
            const currentSalary = calculateCurrentMonthSalary(
              Number(emp.salary),
              emp.hire_date,
            );
            const isProrated = currentSalary < Number(emp.salary);

            return (
              <div
                className="employee-card"
                key={emp.id}
              >
                <div className="emp-card-header">
                  <span className="status-badge">
                    {emp.status === "active"
                      ? isArabic
                        ? "نشط"
                        : "Active"
                      : emp.status}
                  </span>
                  <h3>{emp.name}</h3>
                </div>

                <p className="emp-job">{emp.job}</p>

                <div className="emp-details">
                  {emp.phone && (
                    <div className="detail-row">
                      <span dir="ltr">{emp.phone}</span>
                      <Phone size={14} color="#A0AEC0" />
                    </div>
                  )}

                  {emp.role && (
                    <div className="detail-row role-row">
                      <span className="role-name">
                        <Shield size={12} /> {emp.role.name}
                      </span>
                      <span className="label">
                        {isArabic ? "الصلاحية:" : "Role:"}
                      </span>
                    </div>
                  )}

                  <div className="detail-row">
                    <span>{Number(emp.salary).toLocaleString("en-EG")} ج.م</span>
                    <span className="label">
                      {isArabic ? "الراتب الأساسي:" : "Base Salary:"}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span>
                      {emp.payday} {isArabic ? "من كل شهر" : "th of month"}
                    </span>
                    <span className="label">
                      {isArabic ? "يوم صرف الراتب:" : "Payday:"}
                    </span>
                  </div>
                </div>

                <div className="emp-card-footer">
                  <button
                    type="button"
                    aria-label={isArabic ? `تعديل بيانات ${emp.name}` : `Edit ${emp.name}`}
                    title={isArabic ? "تعديل الموظف" : "Edit employee"}
                    onClick={() => handleEditClick(emp)}
                    className="icon-btn"
                  >
                    <Edit2 size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={isArabic ? `حذف بيانات ${emp.name}` : `Delete ${emp.name}`}
                    className="icon-btn text-red"
                    onClick={() => handleDelete(emp.id)}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>

                  <div className="salary-calculation">
                    <span className="label">
                      {isArabic ? "المستحق هذا الشهر:" : "Due this month:"}
                    </span>
                    <span
                      className={`value ${isProrated ? "text-warning" : "text-teal"}`}
                    >
                      {currentSalary.toLocaleString("en-EG")} ج.م
                    </span>
                    {isProrated && (
                      <span className="prorated-note">
                        {isArabic ? "(مخصوم أيام)" : "(Prorated)"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pass editingEmployee to the modal */}
      <NewEmployeeModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEmployee(null);
        }}
        onEmployeeAdded={fetchEmployees}
        employeeToEdit={editingEmployee}
      />
    </div>
  );
};
