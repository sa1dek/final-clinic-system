import React, { useState } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { MobileNav } from "./components/layout/MobileNav";
import {
  LoginView,
  Sidebar,
  Header,
  DashboardView,
  PatientsView,
  VisitsView,
  ExpensesView,
  EmployeesView,
  RolesView,
  SurgeriesView,
  AIAssistantView,
  PatientDetailView,
  ReportsView,
  SettingsView,
  ImagingVaultView,
  AuditLogsView,
} from "./components";
import "./App.css";

const AppContent: React.FC = () => {
  const { currentTab, setCurrentTab, isAuthenticated, isLoading } = useApp();

  // State to control the mobile sidebar drawer
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  if (isLoading) return <div className="loading-screen">جاري التحميل...</div>;
  if (!isAuthenticated) return <LoginView />;

  const renderCurrentView = () => {
    switch (currentTab) {
      case "dashboard":
        return <DashboardView />;
      case "patients":
        return <PatientsView />;
      case "patient-detail":
        return <PatientDetailView />;
      case "visits":
        return <VisitsView />;
      case "expenses":
        return <ExpensesView />;
      case "employees":
        return <EmployeesView />;
      case "roles":
        return <RolesView />;
      case "surgeries":
        return <SurgeriesView />;
      case "ai":
        return <AIAssistantView />;
      case "reports":
        return <ReportsView />;
      case "settings":
        return <SettingsView />;
      case "imaging":
        return <ImagingVaultView />;
      case "audit-logs":
        return <AuditLogsView />;
      default:
        return <DashboardView />;
    }
  };

  const handleQuickAdd = () => {
    setCurrentTab("patients");
  };

  return (
    <div className="app-layout">
      {/* Overlay to close sidebar when clicking outside */}
      {isSidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* Pass isOpen and onClose to Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="app-main">
        {/* Pass a function to Header to open the sidebar */}
        <Header onMenuClick={() => setIsSidebarOpen(true)} isMenuOpen={isSidebarOpen} />
        <main className="page-content">{renderCurrentView()}</main>
      </div>

      <MobileNav onQuickAdd={handleQuickAdd} />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
