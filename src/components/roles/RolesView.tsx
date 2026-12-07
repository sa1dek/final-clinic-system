import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { Plus, Shield, CheckCircle2, Pencil } from "lucide-react";
import { NewRoleModal } from "./NewRoleModal";
import "./RolesView.css";

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  is_system: boolean;
}

export const RolesView: React.FC = () => {
  const { language } = useApp();
  const isArabic = language === "ar";
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  const fetchRoles = async () => {
    try {
      const res = await apiClient.get("/roles/");
      setRoles(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  return (
    <div className="roles-container">
      <div className="roles-header">
        <div>
          <h1 className="page-title">
            {isArabic ? "الأدوار والصلاحيات" : "Roles & Permissions"}
          </h1>
          <p className="page-subtitle">
            {isArabic
              ? "تحكم في صلاحيات موظفيك بناءً على دورهم"
              : "Manage what your staff can see and do"}
          </p>
        </div>
        <button className="btn-primary" onClick={() => { setEditingRole(null); setIsModalOpen(true); }}>
          <Plus size={18} /> {isArabic ? "إضافة دور جديد" : "Add New Role"}
        </button>
      </div>

      <div className="roles-grid">
        {isLoading ? (
          <p className="text-center">
            {isArabic ? "جاري التحميل..." : "Loading..."}
          </p>
        ) : (
          roles.map((role) => (
            <div className="role-card" key={role.id}>
              <div className="role-card-header">
                <div className="role-icon">
                  <Shield size={24} color="#5FC5B6" />
                </div>
                <div>
                  <h3>{role.name}</h3>
                  {role.is_system && (
                    <span className="system-badge">System</span>
                  )}
                </div>
              </div>

              <p className="role-desc">
                {role.description ||
                  (isArabic ? "لا يوجد وصف" : "No description")}
              </p>

              <div className="role-permissions">
                <p className="perm-label">
                  {isArabic ? "الصلاحيات الممنوحة:" : "Granted Permissions:"}
                </p>
                <div className="perm-tags">
                  {role.permissions.includes("*") ? (
                    <span className="perm-tag full-access">
                      <CheckCircle2 size={12} />{" "}
                      {isArabic ? "كل الصلاحيات" : "All Permissions"}
                    </span>
                  ) : (
                    role.permissions.slice(0, 4).map((p) => (
                      <span className="perm-tag" key={p}>
                        {p}
                      </span>
                    ))
                  )}
                  {role.permissions.length > 4 &&
                    !role.permissions.includes("*") && (
                      <span className="perm-tag">
                        +{role.permissions.length - 4}
                      </span>
                    )}
                </div>
              </div>
              <button type="button" className="role-edit-btn btn-outline" onClick={() => { setEditingRole(role); setIsModalOpen(true); }}>
                <Pencil size={16} aria-hidden="true" /> {isArabic ? "تعديل الدور والصلاحيات" : "Edit role & permissions"}
              </button>
            </div>
          ))
        )}
      </div>

      <NewRoleModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingRole(null); }}
        onRoleAdded={fetchRoles}
        role={editingRole}
      />
    </div>
  );
};
