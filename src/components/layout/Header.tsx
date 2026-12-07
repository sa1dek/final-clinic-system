import React from "react";
import { useApp } from "../../context/AppContext";
import { Globe, Moon, Sun, Menu } from "lucide-react";
import { AuthenticatedImage } from "../common/AuthenticatedImage";
import "./Header.css";

interface HeaderProps {
  onMenuClick: () => void;
  isMenuOpen: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick, isMenuOpen }) => {
  const { language, setLanguage, currentUser, tenant, theme, toggleTheme } =
    useApp();
  const isArabic = language === "ar";

  return (
    <header className="app-header">
      <div className="header-left">
        {/* Hamburger Menu (Visible only on mobile) */}
        <button className="mobile-menu-btn" onClick={onMenuClick} aria-label={isArabic ? "فتح القائمة" : "Open menu"} aria-expanded={isMenuOpen} aria-controls="clinic-sidebar">
          <Menu size={24} aria-hidden="true" />
        </button>

        <button
          className="btn-outline lang-btn"
          onClick={() => setLanguage(isArabic ? "en" : "ar")}
        >
          <Globe size={16} aria-hidden="true" /> {isArabic ? "English" : "عربي"}
        </button>

        <button className="theme-toggle-btn" onClick={toggleTheme} aria-label={isArabic ? (theme === "dark" ? "تفعيل الوضع الفاتح" : "تفعيل الوضع الداكن") : (theme === "dark" ? "Switch to light theme" : "Switch to dark theme")}>
          {theme === "dark" ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
        </button>
      </div>

      <div className="header-right">
        <div className="user-info-header">
          <span className="header-clinic-name">
            {tenant?.name || "My Clinic"}
          </span>
          <span className="header-user-name">{currentUser?.full_name}</span>
        </div>

        {currentUser?.avatar_url ? (
          <AuthenticatedImage
            src={currentUser.avatar_url}
            alt=""
            className="header-avatar-img"
          />
        ) : (
          <div className="header-avatar">
            {currentUser?.full_name ? currentUser.full_name.charAt(0) : "U"}
          </div>
        )}
      </div>
    </header>
  );
};
