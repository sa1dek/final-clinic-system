import React, { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { X } from "lucide-react";
import "./NewRoleModal.css";

interface NewRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRoleAdded: () => void;
  role?: { id: string; name: string; description?: string | null; permissions: string[] } | null;
}

// List of all available system permissions
const AVAILABLE_PERMISSIONS = [
  {
    id: "view_dashboard",
    labelAr: "عرض لوحة التحكم",
    labelEn: "View Dashboard",
  },
  { id: "view_patients", labelAr: "عرض المرضى", labelEn: "View Patients" },
  {
    id: "manage_patients",
    labelAr: "إدارة المرضى (إضافة/تعديل)",
    labelEn: "Manage Patients",
  },
  { id: "view_visits", labelAr: "عرض الزيارات", labelEn: "View Visits" },
  { id: "manage_visits", labelAr: "إدارة الزيارات", labelEn: "Manage Visits" },
  { id: "view_radiology", labelAr: "عرض الأشعة", labelEn: "View Radiology" },
  { id: "manage_radiology", labelAr: "إضافة الأشعة", labelEn: "Manage Radiology" },
  { id: "view_surgeries", labelAr: "عرض العمليات", labelEn: "View Surgeries" },
  {
    id: "manage_surgeries",
    labelAr: "إدارة العمليات الجراحية",
    labelEn: "Manage Surgeries",
  },
  {
    id: "use_ai",
    labelAr: "استخدام المساعد الذكي",
    labelEn: "Use AI Assistant",
  },
  {
    id: "manage_staff",
    labelAr: "إدارة الموظفين",
    labelEn: "Manage Employees",
  },
  {
    id: "manage_expenses",
    labelAr: "إدارة المصروفات",
    labelEn: "Manage Expenses",
  },
  { id: "view_reports", labelAr: "عرض التقارير", labelEn: "View Reports" },
  { id: "view_audit_logs", labelAr: "عرض سجل العمليات", labelEn: "View Audit Log" },
  {
    id: "manage_settings",
    labelAr: "إدارة الإعدادات",
    labelEn: "Manage Settings",
  },
  {
    id: "manage_roles",
    labelAr: "إدارة الأدوار والصلاحيات",
    labelEn: "Manage Roles",
  },
];

const PERMISSION_GROUPS = [
  { key: "care", labelAr: "المرضى والزيارات", labelEn: "Patients & visits", ids: ["view_dashboard", "view_patients", "manage_patients", "view_visits", "manage_visits"] },
  { key: "clinical", labelAr: "الخدمات الطبية", labelEn: "Clinical services", ids: ["view_radiology", "manage_radiology", "view_surgeries", "manage_surgeries", "use_ai"] },
  { key: "operations", labelAr: "تشغيل العيادة", labelEn: "Clinic operations", ids: ["manage_staff", "manage_expenses", "view_reports", "view_audit_logs"] },
  { key: "access", labelAr: "الإعدادات والصلاحيات", labelEn: "Settings & access", ids: ["manage_settings", "manage_roles"] },
];

export const NewRoleModal: React.FC<NewRoleModalProps> = ({ isOpen, onClose, onRoleAdded, role }) => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setName(role?.name || "");
    setDescription(role?.description || "");
    setSelectedPermissions(role?.permissions.includes("*") ? ["*"] : role?.permissions || []);
  }, [isOpen, role]);

  if (!isOpen) return null;

  const handlePermissionToggle = (permissionId: string) => {
    setSelectedPermissions((previous) => {
      if (permissionId === "*") return previous.includes("*") ? [] : ["*"];
      if (previous.includes("*")) {
        return AVAILABLE_PERMISSIONS.map((permission) => permission.id).filter((id) => id !== permissionId);
      }
      const current = previous.filter((permission) => permission !== "*");
      return current.includes(permissionId)
        ? current.filter((permission) => permission !== permissionId)
        : [...current, permissionId];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        name,
        description,
        permissions: selectedPermissions,
      };
      if (role) await apiClient.patch(`/roles/${role.id}`, payload);
      else await apiClient.post("/roles/", payload);
      onRoleAdded();
      onClose();
      setName("");
      setDescription("");
      setSelectedPermissions([]);
    } catch (error) {
      console.error("Failed to save role", error);
      const detail = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      alert(detail || (isArabic ? "حدث خطأ أثناء الحفظ" : "Could not save role"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content role-modal-content">
        <div className="modal-header">
          <h2>{role ? (isArabic ? "تعديل الدور والصلاحيات" : "Edit Role & Permissions") : (isArabic ? "إنشاء دور جديد" : "Create New Role")}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق النموذج" : "Close form"}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>
              {isArabic
                ? "اسم الدور (مثال: سكرتير، ممرض)"
                : "Role Name (e.g., Secretary, Nurse)"}{" "}
              *
            </label>
            <input
              required
              maxLength={100}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>{isArabic ? "وصف مختصر" : "Short Description"}</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>
              {isArabic ? "الصلاحيات المتاحة" : "Available Permissions"}
            </label>
            <div className="permissions-grid">
              <label className="permission-checkbox-label">
                <input type="checkbox" checked={selectedPermissions.includes("*")} onChange={() => handlePermissionToggle("*")} />
                <span>{isArabic ? "كل الصلاحيات" : "Full access"}</span>
              </label>
              {PERMISSION_GROUPS.map((group) => (
                <fieldset className="permission-group" key={group.key}>
                  <legend>{isArabic ? group.labelAr : group.labelEn}</legend>
                  <div className="permission-group-list">
                    {group.ids.map((id) => {
                      const permission = AVAILABLE_PERMISSIONS.find((item) => item.id === id);
                      if (!permission) return null;
                      return <label key={permission.id} className="permission-checkbox-label">
                        <input
                          type="checkbox"
                          checked={selectedPermissions.includes("*") || selectedPermissions.includes(permission.id)}
                          onChange={() => handlePermissionToggle(permission.id)}
                        />
                        <span>{isArabic ? permission.labelAr : permission.labelEn}</span>
                      </label>;
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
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
                  ? role ? "حفظ التعديلات" : "حفظ الدور"
                  : role ? "Save Changes" : "Save Role"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
