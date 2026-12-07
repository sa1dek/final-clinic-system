import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import apiClient from "../api/client";

interface Role {
  id: string;
  name: string;
  permissions: string[];
}

interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  is_active: boolean;
  is_super_admin: boolean;
  tenant_id: string | null;
  role: Role | null;
}

interface Tenant {
  id: string;
  name: string;
  specialty: string;
  plan: string;
  settings: any;
}

interface AppContextType {
  language: "ar" | "en";
  setLanguage: (lang: "ar" | "en") => void;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  selectedPatientId: string | null;
  setSelectedPatientId: (id: string | null) => void;

  theme: "dark" | "light";
  toggleTheme: () => void;

  currentUser: User | null;
  tenant: Tenant | null;
  setTenant: (tenant: Tenant) => void;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;

  patients: any[];
  visits: any[];
  aiPrefillData: any;
  setAiPrefillData: (data: any) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<"ar" | "en">("ar");
  const [currentTab, setCurrentTab] = useState<string>("dashboard");
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    null,
  );

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    const storedTheme = localStorage.getItem("app_theme");
    return storedTheme === "light" || storedTheme === "dark" ? storedTheme : "dark";
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [aiPrefillData, setAiPrefillData] = useState<any>(null);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  useEffect(() => {
    const clearExpiredSession = () => {
      setCurrentUser(null);
      setTenant(null);
      setCurrentTab("dashboard");
    };
    window.addEventListener("auth:expired", clearExpiredSession);
    return () => window.removeEventListener("auth:expired", clearExpiredSession);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      theme === "dark" ? "#0c171c" : "#edf4f3",
    );
    if (typeof window !== "undefined") localStorage.setItem("app_theme", theme);
  }, [theme]);

  const setLanguage = (lang: "ar" | "en") => setLanguageState(lang);
  const toggleTheme = () =>
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  // Refresh User Function (Inside the component!)
  const refreshUser = async () => {
    try {
      const res = await apiClient.get("/auth/me");
      setCurrentUser(res.data);
      if (res.data.tenant_id) {
        try {
          const tenantRes = await apiClient.get("/tenants/profile");
          setTenant(tenantRes.data);
        } catch (error) {
          setTenant(null);
          console.error("Failed to refresh tenant", error);
        }
      } else {
        setTenant(null);
      }
    } catch (error) {
      console.error("Failed to refresh user", error);
      if (typeof window !== "undefined" && !localStorage.getItem("access_token")) {
        setCurrentUser(null);
        setTenant(null);
      }
    }
  };

  useEffect(() => {
    const fetchUserAndTenant = async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const userRes = await apiClient.get("/auth/me");
        setCurrentUser(userRes.data);

        if (userRes.data.tenant_id) {
          try {
            const tenantRes = await apiClient.get("/tenants/profile");
            setTenant(tenantRes.data);
          } catch (tenantError) {
            console.error("Failed to fetch tenant", tenantError);
            setTenant(null);
          }
        }
      } catch (error) {
        console.error("Failed to fetch data", error);
        localStorage.removeItem("access_token");
        setCurrentUser(null);
        setTenant(null);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUserAndTenant();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.post("/auth/login", {
        email: email.trim(),
        password,
      });
      localStorage.setItem("access_token", response.data.access_token);
      const userRes = await apiClient.get("/auth/me");
      setCurrentUser(userRes.data);
      if (userRes.data.tenant_id) {
        try {
          const tenantRes = await apiClient.get("/tenants/profile");
          setTenant(tenantRes.data);
        } catch (tenantError) {
          console.error("Failed to fetch tenant", tenantError);
          setTenant(null);
        }
      } else {
        setTenant(null);
      }
    } catch (error) {
      localStorage.removeItem("access_token");
      setCurrentUser(null);
      setTenant(null);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    setCurrentUser(null);
    setTenant(null);
    setCurrentTab("dashboard");
  };

  const hasPermission = (permission: string): boolean => {
    if (!currentUser) return false;
    if (currentUser.is_super_admin) return true;
    if (currentUser.role?.permissions.includes("*")) return true;
    return currentUser.role?.permissions.includes(permission) || false;
  };

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        currentTab,
        setCurrentTab,
        selectedPatientId,
        setSelectedPatientId,
        theme,
        toggleTheme,
        currentUser,
        tenant,
        setTenant,
        refreshUser,
        isAuthenticated: !!currentUser,
        isLoading,
        login,
        logout,
        hasPermission,
        patients: [],
        visits: [],
        aiPrefillData,
        setAiPrefillData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within an AppProvider");
  return context;
};
