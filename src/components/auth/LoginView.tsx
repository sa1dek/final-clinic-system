import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import "./LoginView.css";

export const LoginView: React.FC = () => {
  const { login, language } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isArabic = language === "ar";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(email, password);
    } catch (err: any) {
      const status = err?.response?.status;
      setError(status === 401
        ? (isArabic ? "البريد الإلكتروني أو كلمة المرور غير صحيحة" : "Invalid email or password")
        : status
          ? (isArabic ? "تعذر تسجيل الدخول. راجع بيانات الحساب أو صلاحياته." : "Sign in failed. Check your account details or access.")
          : (isArabic ? "تعذر الاتصال بالخادم. تأكد أن الباك إند يعمل ثم حاول مرة أخرى." : "Cannot reach the server. Make sure the backend is running and try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <h1 className="login-title">OmniClinic SaaS</h1>
        <p className="login-subtitle">
          {isArabic ? "تسجيل الدخول للعيادة" : "Clinic Login"}
        </p>

        {error && <div className="login-error">{error}</div>}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              {isArabic ? "البريد الإلكتروني" : "Email"}
            </label>
            <input
              type="email"
              id="login-email"
              className="form-input"
              autoComplete="username"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              {isArabic ? "كلمة المرور" : "Password"}
            </label>
            <input
              type="password"
              id="login-password"
              className="form-input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? isArabic
                ? "جاري الدخول..."
                : "Logging in..."
              : isArabic
                ? "دخول"
                : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
};
