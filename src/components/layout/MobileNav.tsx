import React from "react";
import { useApp } from "../../context/AppContext";
import {
  LayoutDashboard,
  Users,
  Plus,
  CalendarDays,
  Settings,
} from "lucide-react";
import "./MobileNav.css";

interface MobileNavProps {
  onQuickAdd: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ onQuickAdd }) => {
  const { currentTab, setCurrentTab, language } = useApp();
  const isArabic = language === "ar";

  return (
    <nav className="mobile-nav" aria-label={isArabic ? "تنقل سريع" : "Quick navigation"}>
      <button
        className={`mobile-nav-item ${currentTab === "dashboard" ? "active" : ""}`}
        onClick={() => setCurrentTab("dashboard")}
        aria-current={currentTab === "dashboard" ? "page" : undefined}
      >
        <LayoutDashboard size={20} />
        <span>{isArabic ? "الرئيسية" : "Home"}</span>
      </button>

      <button
        className={`mobile-nav-item ${currentTab === "patients" ? "active" : ""}`}
        onClick={() => setCurrentTab("patients")}
        aria-current={currentTab === "patients" ? "page" : undefined}
      >
        <Users size={20} />
        <span>{isArabic ? "المرضى" : "Patients"}</span>
      </button>

      <button className="mobile-nav-add" onClick={onQuickAdd} aria-label={isArabic ? "إضافة مريض" : "Add patient"}>
        <Plus size={24} aria-hidden="true" />
      </button>

      <button
        className={`mobile-nav-item ${currentTab === "visits" ? "active" : ""}`}
        onClick={() => setCurrentTab("visits")}
        aria-current={currentTab === "visits" ? "page" : undefined}
      >
        <CalendarDays size={20} />
        <span>{isArabic ? "الزيارات" : "Visits"}</span>
      </button>

      <button
        className={`mobile-nav-item ${currentTab === "settings" ? "active" : ""}`}
        onClick={() => setCurrentTab("settings")}
        aria-current={currentTab === "settings" ? "page" : undefined}
      >
        <Settings size={20} />
        <span>{isArabic ? "الإعدادات" : "Settings"}</span>
      </button>
    </nav>
  );
};
