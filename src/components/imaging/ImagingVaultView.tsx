import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Film, Plus, Camera, X, Eye } from 'lucide-react';
import { BodyPart, XrayType } from '../../types';
import { translations } from '../../locales/i18n';
import apiClient from '../../api/client';
import './ImagingVaultView.css';
import { AuthenticatedImage } from '../common/AuthenticatedImage';

interface ImagingPatient {
  id: string;
  code: string;
  first_name: string;
  last_name: string;
}

interface ImagingRecord {
  id: string;
  patient_id: string;
  imaging_type: string;
  body_part: string;
  findings: string | null;
  image_url: string | null;
  created_at: string;
}

export const ImagingVaultView: React.FC = () => {
  const { language, setSelectedPatientId, setCurrentTab } = useApp();
  const t = translations[language];
  const [patients, setPatients] = useState<ImagingPatient[]>([]);
  const [xrays, setXrays] = useState<ImagingRecord[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [filterPart, setFilterPart] = useState<'all' | BodyPart>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedXrayForView, setSelectedXrayForView] = useState<any | null>(null);

  // Form
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [xrayType, setXrayType] = useState<XrayType>('xray');
  const [bodyPart, setBodyPart] = useState<BodyPart>('knee');
  const [findings, setFindings] = useState('');

  useEffect(() => {
    Promise.all([apiClient.get('/patients/'), apiClient.get('/radiology/')])
      .then(([patientsResponse, imagingResponse]) => {
        setPatients(patientsResponse.data);
        setXrays(imagingResponse.data);
        if (!patientId && patientsResponse.data.length) setPatientId(patientsResponse.data[0].id);
      })
      .catch(() => setError(isArabic ? 'تعذر تحميل سجل الأشعة' : 'Could not load imaging records'));
  }, []);

  const isArabic = language === 'ar';

  const filtered = xrays.filter((x) => filterPart === 'all' || x.body_part === filterPart);

  const handleAddImaging = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return;
    setIsSaving(true);
    setError('');
    const payload = new FormData();
    payload.append('patient_id', patientId);
    payload.append('imaging_type', xrayType);
    payload.append('body_part', bodyPart);
    payload.append('findings', findings);
    if (file) payload.append('file', file);
    try {
      await apiClient.post('/radiology/', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const imagingResponse = await apiClient.get('/radiology/');
      setXrays(imagingResponse.data);
      setShowAddModal(false);
      setFindings('');
      setFile(null);
    } catch {
      setError(isArabic ? 'تعذر حفظ الأشعة' : 'Could not save imaging record');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="iv-page">
      {/* Header */}
      <div className="iv-header">
        <div>
          <h1 className="iv-title">
            {t.imaging}
          </h1>
          <p className="iv-subtitle">
            {isArabic ? 'أرشيف الأشعة الرقمية والتصوير المقطعي والرنين' : 'Digital Radiology & Imaging Archive'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="btn-primary iv-add-button"
        >
          <Plus className="w-4 h-4" />
          <span>{t.addImaging}</span>
        </button>
      </div>

      {/* Anatomical Filter Segmented Pills */}
      <div className="iv-filterbar glass-panel" role="group" aria-label={isArabic ? 'تصفية حسب موضع الأشعة' : 'Filter by imaging area'}>
        <button
          type="button"
          onClick={() => setFilterPart('all')}
          className={`iv-filter-btn ${filterPart === 'all' ? 'active' : ''}`}
        >
          {isArabic ? 'كل المفاصل' : 'All Joints'}
        </button>
        <button
          type="button"
          onClick={() => setFilterPart('knee')}
          className={`iv-filter-btn ${filterPart === 'knee' ? 'active' : ''}`}
        >
          {t.knee}
        </button>
        <button
          type="button"
          onClick={() => setFilterPart('spine_lumbar')}
          className={`iv-filter-btn ${filterPart === 'spine_lumbar' ? 'active' : ''}`}
        >
          {t.spine_lumbar}
        </button>
        <button
          type="button"
          onClick={() => setFilterPart('shoulder')}
          className={`iv-filter-btn ${filterPart === 'shoulder' ? 'active' : ''}`}
        >
          {t.shoulder}
        </button>
        <button
          type="button"
          onClick={() => setFilterPart('hip')}
          className={`iv-filter-btn ${filterPart === 'hip' ? 'active' : ''}`}
        >
          {t.hip}
        </button>
        <button
          type="button"
          onClick={() => setFilterPart('wrist')}
          className={`iv-filter-btn ${filterPart === 'wrist' ? 'active' : ''}`}
        >
          {t.wrist}
        </button>
      </div>

      {/* Gallery Grid */}
      <div className="iv-gallery">
        {error && <p role="alert" aria-live="polite" className="iv-error">{error}</p>}
        {!error && filtered.length === 0 && <p className="iv-empty">{isArabic ? 'لا توجد صور أشعة لهذا الفلتر بعد.' : 'No imaging records match this filter yet.'}</p>}
        {filtered.map((item) => {
          const patient = patients.find((p) => p.id === item.patient_id);
          return (
            <div
              key={item.id}
              className="iv-image-card glass-panel"
            >
              <button
                type="button"
                onClick={() => setSelectedXrayForView(item)}
                className="iv-preview"
                aria-label={isArabic ? `عرض أشعة ${item.body_part}` : `View ${item.body_part} imaging`}
              >
                {item.image_url ? (
                  <AuthenticatedImage src={item.image_url} alt={item.findings || (isArabic ? 'صورة أشعة' : 'Radiology image')} width="640" height="360" loading="lazy" />
                ) : <Film className="iv-film-icon" aria-hidden="true" />}
                <span className="iv-type-badge">
                  {item.imaging_type.toUpperCase()}
                </span>
                <span className="iv-view-indicator"><Eye size={20} aria-hidden="true" /></span>
              </button>

              <div className="iv-image-meta">
                <div className="iv-image-heading">
                  <button
                    type="button"
                    onClick={() => {
                      if (patient) {
                        setSelectedPatientId(patient.id);
                        setCurrentTab('patient-detail');
                      }
                    }}
                    className="iv-patient-link"
                  >
                    {patient ? `${patient.first_name} ${patient.last_name}` : (isArabic ? 'مريض' : 'Patient')}
                  </button>
                  <span className="iv-date tabular-nums">
                    {new Intl.DateTimeFormat(isArabic ? 'ar-EG-u-nu-latn' : 'en-GB').format(new Date(item.created_at))}
                  </span>
                </div>

                <div className="iv-findings">
                  {item.findings || (isArabic ? 'لا توجد ملاحظات مسجلة.' : 'No findings recorded.')}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: View Full Image */}
      {selectedXrayForView && (
        <div className="iv-modal-backdrop" onClick={() => setSelectedXrayForView(null)}>
          <div className="iv-preview-modal" role="dialog" aria-modal="true" aria-label={isArabic ? 'معاينة الأشعة' : 'Imaging preview'} onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              onClick={() => setSelectedXrayForView(null)}
              className="iv-modal-close"
              aria-label={isArabic ? 'إغلاق المعاينة' : 'Close preview'}
            >
              <X size={20} aria-hidden="true" />
            </button>
            <div className="iv-preview-image">
                {selectedXrayForView.image_url && <AuthenticatedImage src={selectedXrayForView.image_url} alt={selectedXrayForView.findings || (isArabic ? 'صورة الأشعة كاملة' : 'Full imaging preview')} width="1200" height="900" />}
            </div>
            <div className="iv-preview-details">
              <div className="iv-preview-title">
                {selectedXrayForView.imaging_type.toUpperCase()} - {selectedXrayForView.body_part}
              </div>
              <p>
                {selectedXrayForView.findings || (isArabic ? 'لا توجد ملاحظات مسجلة.' : 'No findings recorded.')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Imaging */}
      {showAddModal && (
        <div className="iv-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="iv-add-modal" role="dialog" aria-modal="true" aria-label={t.addImaging} onClick={(event) => event.stopPropagation()}>
            <div className="iv-modal-header">
              <h3>{t.addImaging}</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="iv-modal-close"
                aria-label={isArabic ? 'إغلاق النموذج' : 'Close form'}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleAddImaging} className="iv-imaging-form">
              <div>
                <label htmlFor="imaging-patient">{t.patientName}</label>
                <select
                  id="imaging-patient"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.first_name} {p.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="iv-form-fields">
                <div>
                  <label htmlFor="imaging-type">{t.imagingType}</label>
                  <select
                    id="imaging-type"
                    value={xrayType}
                    onChange={(e) => setXrayType(e.target.value as any)}
                  >
                    <option value="xray">{t.xray}</option>
                    <option value="mri">{t.mri}</option>
                    <option value="ct">{t.ct}</option>
                    <option value="ultrasound">{t.ultrasound}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="imaging-body-part">{t.bodyPart}</label>
                  <select
                    id="imaging-body-part"
                    value={bodyPart}
                    onChange={(e) => {
                      const b = e.target.value as BodyPart;
                      setBodyPart(b);
                    }}
                  >
                    <option value="knee">{t.knee}</option>
                    <option value="spine_lumbar">{t.spine_lumbar}</option>
                    <option value="spine_cervical">{t.spine_cervical}</option>
                    <option value="shoulder">{t.shoulder}</option>
                    <option value="hip">{t.hip}</option>
                    <option value="wrist">{t.wrist}</option>
                    <option value="ankle">{t.ankle}</option>
                  </select>
                </div>
              </div>

              <label htmlFor="imaging-file" className="iv-file-label">
                <Camera size={18} aria-hidden="true" />
                <span>{file?.name || (isArabic ? 'التقاط صورة أو اختيار ملف' : 'Capture or choose an image')}</span>
                <input id="imaging-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" capture="environment" className="iv-file-input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </label>

              <div>
                <label htmlFor="imaging-findings">{t.findings}</label>
                <textarea
                  id="imaging-findings"
                  rows={3}
                  value={findings}
                  onChange={(e) => setFindings(e.target.value)}
                  placeholder={isArabic ? 'أضف ملاحظات الأشعة…' : 'Add imaging findings…'}
                />
              </div>

              <div className="iv-form-actions">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-outline"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSaving || patients.length === 0}
                  className="btn-primary"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
