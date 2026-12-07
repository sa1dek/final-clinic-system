import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { translations } from '../../locales/i18n';
import apiClient from '../../api/client';
import './AuditLogsView.css';

interface AuditLog {
  id: string;
  userName: string;
  action: string;
  entity: string;
  entityId: string;
  timestamp: string;
  ipAddress?: string | null;
}

export const AuditLogsView: React.FC = () => {
  const { language } = useApp();
  const t = translations[language];
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState(false);
  const isArabic = language === 'ar';

  useEffect(() => {
    apiClient.get('/audit-logs/').then((response) => setAuditLogs(response.data)).catch((loadError) => {
      console.error(loadError);
      setError(true);
    });
  }, []);

  return (
    <div className="audit-log-page space-y-6 pb-24 lg:pb-8">
      <div>
        <h1 className="page-title">
          {t.auditLogs}
        </h1>
        <p className="page-subtitle">
          {isArabic ? 'سجل الأمان وتدقيق العمليات والتعديلات السريرية' : 'Security audit trail & clinical modification logs'}
        </p>
      </div>

      <div className="audit-log-card glass-panel">
        <div className="overflow-x-auto">
          <table className="audit-log-table">
            <thead>
              <tr>
                <th className="py-3 px-4 text-start">{isArabic ? 'التوقيت' : 'Timestamp'}</th>
                <th className="py-3 px-4 text-start">{isArabic ? 'المستخدم' : 'User'}</th>
                <th className="py-3 px-4 text-start">{isArabic ? 'الإجراء المنفذ' : 'Action'}</th>
                <th className="py-3 px-4 text-start">{isArabic ? 'الكيان' : 'Entity'}</th>
                <th className="py-3 px-4 text-end">{isArabic ? 'عنوان IP' : 'IP Address'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="audit-time">
                    {new Date(log.timestamp).toLocaleString(isArabic ? 'ar-EG-u-nu-latn' : 'en-US')}
                  </td>
                  <td className="audit-user">
                    {log.userName}
                  </td>
                  <td>
                    {log.action}
                  </td>
                  <td className="audit-entity">
                    {log.entity} #{log.entityId.slice(0, 8)}
                  </td>
                  <td className="audit-ip">
                    {log.ipAddress || '—'}
                  </td>
                </tr>
              ))}
              {error && <tr><td colSpan={5} className="audit-empty" role="alert">{isArabic ? 'تعذر تحميل سجل النشاط. أعد المحاولة بعد التحقق من الاتصال.' : 'Could not load the activity log. Check your connection and try again.'}</td></tr>}
              {!error && auditLogs.length === 0 && <tr><td colSpan={5} className="audit-empty">{isArabic ? 'لا توجد عمليات مسجلة بعد.' : 'No activity has been recorded yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
