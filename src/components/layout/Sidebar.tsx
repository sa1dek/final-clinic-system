import React from "react";
import { useApp } from "../../context/AppContext";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Activity,
  Brain,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
  Image as ImageIcon,
  Stethoscope,
  Shield,
  X,
} from "lucide-react";
import "./Sidebar.css";
import { AuthenticatedImage } from "../common/AuthenticatedImage";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const {
    currentTab,
    setCurrentTab,
    language,
    hasPermission,
    logout,
    currentUser,
  } = useApp();
  const isArabic = language === "ar";

  const handleNavClick = (id: string) => {
    setCurrentTab(id);
    onClose(); // Close sidebar on mobile after clicking
  };

  const NavItem = ({ id, labelAr, labelEn, icon: Icon, permission }: any) => {
    if (!hasPermission(permission)) return null;
    return (
      <button
        className={`nav-item ${currentTab === id ? "active" : ""}`}
        onClick={() => handleNavClick(id)}
        aria-current={currentTab === id ? "page" : undefined}
      >
        <Icon size={20} />
        <span>{isArabic ? labelAr : labelEn}</span>
      </button>
    );
  };

  return (
    <aside id="clinic-sidebar" aria-label={isArabic ? "القائمة الرئيسية" : "Main navigation"} className={`sidebar ${isOpen ? "open" : ""}`}>
      <div className="sidebar-brand">
        {/* Close button for mobile */}
        <button className="mobile-close-btn" onClick={onClose} aria-label={isArabic ? "إغلاق القائمة" : "Close menu"}>
          <X size={24} aria-hidden="true" />
        </button>
        <h2 className="system-logo">OmniClinic</h2>
        <p className="system-sub">SaaS Platform</p>
      </div>

      <div className="sidebar-menu">
        <div className="menu-group">
          <p className="menu-label">{isArabic ? "الرئيسية" : "Main"}</p>
          <NavItem
            id="dashboard"
            labelAr="لوحة التحكم"
            labelEn="Dashboard"
            icon={LayoutDashboard}
            permission="view_dashboard"
          />
          <NavItem
            id="patients"
            labelAr="سجل المرضى"
            labelEn="Patients"
            icon={Users}
            permission="view_patients"
          />
          <NavItem
            id="visits"
            labelAr="الزيارات والكشوفات"
            labelEn="Visits"
            icon={CalendarDays}
            permission="view_visits"
          />
          <NavItem
            id="imaging"
            labelAr="الأشعة والتصوير"
            labelEn="Imaging"
            icon={ImageIcon}
            permission="view_radiology"
          />
          <NavItem
            id="surgeries"
            labelAr="العمليات الجراحية"
            labelEn="Surgeries"
            icon={Stethoscope}
            permission="manage_surgeries"
          />
        </div>

        <div className="menu-group">
          <p className="menu-label">AI</p>
          <NavItem
            id="ai"
            labelAr="المساعد الذكي"
            labelEn="AI Assistant"
            icon={Brain}
            permission="use_ai"
          />
        </div>

        <div className="menu-group">
          <p className="menu-label">{isArabic ? "الإدارة" : "Management"}</p>
          <NavItem
            id="employees"
            labelAr="الموظفين"
            labelEn="Employees"
            icon={Users}
            permission="manage_staff"
          />
          <NavItem
            id="roles"
            labelAr="الأدوار والصلاحيات"
            labelEn="Roles & Permissions"
            icon={Shield}
            permission="manage_roles"
          />
          <NavItem
            id="expenses"
            labelAr="المصروفات"
            labelEn="Expenses"
            icon={Wallet}
            permission="manage_expenses"
          />
          <NavItem
            id="reports"
            labelAr="التقارير"
            labelEn="Reports"
            icon={BarChart3}
            permission="view_reports"
          />
          <NavItem
            id="settings"
            labelAr="الإعدادات"
            labelEn="Settings"
            icon={Settings}
            permission="manage_settings"
          />
        </div>
      </div>

      <div className="sidebar-footer">
        <div className="user-profile">
          {currentUser?.avatar_url ? (
            <AuthenticatedImage
              src={currentUser.avatar_url}
              alt=""
              className="avatar-img"
            />
          ) : (
            <div className="avatar">
              {currentUser?.full_name ? currentUser.full_name.charAt(0) : "U"}
            </div>
          )}
          <div className="user-details">
            <p className="user-name">{currentUser?.full_name || "User"}</p>
            <p className="user-role">{currentUser?.role?.name || "Owner"}</p>
          </div>
        </div>
        <button className="logout-btn" onClick={logout}>
          <LogOut size={18} aria-hidden="true" />
          <span>{isArabic ? "تسجيل الخروج" : "Log out"}</span>
        </button>
      </div>
    </aside>
  );
};
