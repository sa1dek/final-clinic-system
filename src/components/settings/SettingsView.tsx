import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import apiClient from "../../api/client";
import { Building2, Wallet, Save, CheckCircle } from "lucide-react";
import "./SettingsView.css";

export const SettingsView: React.FC = () => {
  const { language, currentUser, setTenant, refreshUser } = useApp();
  const isArabic = language === "ar";

  const [activeTab, setActiveTab] = useState<
    "profile" | "financial"
  >("profile");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const [profileData, setProfileData] = useState({
    owner_name: "",
    name: "",
    phone: "",
    address: "",
    specialty: "",
  });
  const [financialData, setFinancialData] = useState({
    consultation_fee: 0,
    currency: "EGP",
  });
  const fetchSettings = async () => {
    try {
      const res = await apiClient.get("/tenants/profile");
      const data = res.data;

      setProfileData({
        owner_name: currentUser?.full_name || "",
        name: data.name || "",
        phone: data.settings?.phone || "",
        address: data.settings?.address || "",
        specialty: data.specialty || "",
      });
      setFinancialData({
        consultation_fee: data.settings?.consultation_fee || 0,
        currency: data.settings?.currency || "EGP",
      });
    } catch (error) {
      console.error("Failed to load settings", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [currentUser?.full_name]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setShowSuccess(false);

    try {
      let updatedData;
      if (activeTab === "profile") {
        const res = await apiClient.patch("/tenants/profile", {
          name: profileData.name,
          owner_name: profileData.owner_name,
          settings: { phone: profileData.phone, address: profileData.address },
        });
        updatedData = res.data;
        await refreshUser();
      } else if (activeTab === "financial") {
        const res = await apiClient.patch("/tenants/profile", {
          settings: {
            consultation_fee: Number(financialData.consultation_fee),
            currency: financialData.currency,
          },
        });
        updatedData = res.data;
      }

      if (updatedData) setTenant(updatedData);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to save", error);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading)
    return (
      <div className="loading-state">
        {isArabic ? "جاري التحميل..." : "Loading..."}
      </div>
    );

  return (
    <div className="settings-container">
      <div className="settings-header">
        <h1 className="page-title">{isArabic ? "الإعدادات" : "Settings"}</h1>
        <p className="page-subtitle">
          {isArabic
            ? "إدارة بيانات العيادة والنظام"
            : "Manage clinic and system settings"}
        </p>
      </div>

      <div className="settings-layout">
        <div className="settings-sidebar glass-panel">
          <button
            className={`tab-btn ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => setActiveTab("profile")}
          >
            <Building2 size={18} />{" "}
            {isArabic ? "بيانات العيادة" : "Clinic Profile"}
          </button>
          <button
            className={`tab-btn ${activeTab === "financial" ? "active" : ""}`}
            onClick={() => setActiveTab("financial")}
          >
            <Wallet size={18} />{" "}
            {isArabic ? "الإعدادات المالية" : "Financial Settings"}
          </button>
        </div>

        <div className="settings-content glass-panel">
          {showSuccess && (
            <div className="success-alert">
              <CheckCircle size={20} />{" "}
              {isArabic ? "تم الحفظ بنجاح!" : "Saved successfully!"}
            </div>
          )}

          {activeTab === "profile" && (
            <form onSubmit={handleSave} className="settings-form">
              <h3>{isArabic ? "بيانات العيادة" : "Clinic Profile"}</h3>
              <div className="form-group">
                <label>{isArabic ? "اسم صاحب الحساب" : "Account Holder Name"}</label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  value={profileData.owner_name}
                  onChange={(e) => setProfileData({ ...profileData, owner_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>{isArabic ? "اسم العيادة" : "Clinic Name"}</label>
                <input
                  type="text"
                  value={profileData.name}
                  onChange={(e) =>
                    setProfileData({ ...profileData, name: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>{isArabic ? "رقم الهاتف" : "Phone Number"}</label>
                <input
                  type="text"
                  value={profileData.phone}
                  onChange={(e) =>
                    setProfileData({ ...profileData, phone: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>{isArabic ? "العنوان" : "Address"}</label>
                <input
                  type="text"
                  value={profileData.address}
                  onChange={(e) =>
                    setProfileData({ ...profileData, address: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>{isArabic ? "التخصص" : "Specialty"}</label>
                <input
                  type="text"
                  value={profileData.specialty}
                  disabled
                  className="disabled-input"
                />
              </div>

              <button type="submit" className="btn-primary" disabled={isSaving}>
                <Save size={18} />{" "}
                {isSaving ? "..." : isArabic ? "حفظ التعديلات" : "Save Changes"}
              </button>
            </form>
          )}

          {activeTab === "financial" && (
            <form onSubmit={handleSave} className="settings-form">
              <h3>{isArabic ? "الإعدادات المالية" : "Financial Settings"}</h3>
              <div className="form-group">
                <label>
                  {isArabic
                    ? "سعر الكشف الافتراضي"
                    : "Default Consultation Fee"}
                </label>
                <input
                  type="number"
                  value={financialData.consultation_fee}
                  onChange={(e) =>
                    setFinancialData({
                      ...financialData,
                      consultation_fee: Number(e.target.value),
                    })
                  }
                />
                <small className="help-text">
                  {isArabic
                    ? "سيتم إدراج هذا السعر تلقائياً عند تسجيل كشف جديد."
                    : "This amount will auto-fill when creating a new visit."}
                </small>
              </div>
              <div className="form-group">
                <label>{isArabic ? "العملة" : "Currency"}</label>
                <select
                  value={financialData.currency}
                  onChange={(e) =>
                    setFinancialData({
                      ...financialData,
                      currency: e.target.value,
                    })
                  }
                >
                  <option value="EGP">EGP (جنيه مصري)</option>
                  <option value="SAR">SAR (ريال سعودي)</option>
                  <option value="USD">USD (دولار)</option>
                </select>
              </div>
              <button type="submit" className="btn-primary" disabled={isSaving}>
                <Save size={18} />{" "}
                {isSaving ? "..." : isArabic ? "حفظ التعديلات" : "Save Changes"}
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
