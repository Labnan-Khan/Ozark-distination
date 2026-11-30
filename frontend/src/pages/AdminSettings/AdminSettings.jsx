import './AdminSettings.css';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import {
  AdminDataTable,
  AdminModal,
  AdminNotice,
  AdminPageHeader,
  AdminPanel,
  AdminSkeleton
} from '../../components/AdminUI/AdminUI.jsx';
import { ErrorBanner, formatDateTime } from '../../components/ui/ui.jsx';
import { idOf } from '../../utils/admin.js';

function displaySettingValue(value) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function AdminSettings() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/settings');
      setSettings(response.data?.settings || []);
    } catch (err) {
      setError(err?.message || 'Unable to load settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openEditor = (setting) => {
    setNotice('');
    setError('');
    setEditing(setting);
    setDraft(JSON.stringify(setting.value, null, 2));
  };

  const closeEditor = () => {
    setEditing(null);
    setDraft('');
  };

  const saveSetting = async () => {
    let value;
    try {
      value = JSON.parse(draft);
    } catch {
      setError('Value must be valid JSON. Use quotes for text values.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await api.patch(`/admin/settings/${encodeURIComponent(editing.key)}`, { value });
      const updated = response.data?.setting;
      setSettings((current) => current.map((setting) => (setting.key === editing.key ? updated : setting)));
      setNotice(`Setting “${editing.key}” updated.`);
      closeEditor();
    } catch (err) {
      setError(err?.message || 'Unable to update the setting.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-settings-page">
      <AdminPageHeader
        eyebrow="System"
        title="Settings"
        description="Platform configuration returned by the existing admin settings API."
        actions={<button type="button" className="button small secondary" onClick={load} disabled={loading}>Refresh</button>}
      />

      <ErrorBanner error={error} onClose={() => setError('')} />
      <AdminNotice onClose={() => setNotice('')}>{notice}</AdminNotice>

      <AdminPanel title="Configuration" subtitle="Values are validated by the backend when a known key is updated.">
        {loading ? <AdminSkeleton rows={5} /> : (
          <AdminDataTable
            columns={[
              { key: 'key', label: 'Key', className: 'cell-strong' },
              { key: 'value', label: 'Value', render: (row) => <code className="admin-setting-value">{displaySettingValue(row.value)}</code> },
              { key: 'description', label: 'Description', render: (row) => row.description || '—' },
              { key: 'updatedAt', label: 'Updated', render: (row) => formatDateTime(row.updatedAt), className: 'cell-nowrap' },
              {
                key: 'action',
                label: 'Action',
                render: (row) => <button type="button" className="button small" onClick={() => openEditor(row)}>Edit</button>
              }
            ]}
            rows={settings}
            empty="No settings are available."
          />
        )}
      </AdminPanel>

      <AdminModal
        open={Boolean(editing)}
        title={`Edit ${editing?.key || 'setting'}`}
        description={editing?.description || 'Update the value using valid JSON.'}
        onClose={closeEditor}
        footer={
          <>
            <button type="button" className="button secondary" onClick={closeEditor} disabled={busy}>Cancel</button>
            <button type="button" className="button" onClick={saveSetting} disabled={busy}>{busy ? 'Saving…' : 'Save setting'}</button>
          </>
        }
      >
        <div className="admin-setting-editor">
          <label htmlFor="admin-setting-value">JSON value</label>
          <textarea id="admin-setting-value" className="admin-input" rows="10" value={draft} onChange={(event) => setDraft(event.target.value)} spellCheck="false" />
          <small>Examples: <code>10</code>, <code>"USD"</code>, <code>{'{"enabled": true}'}</code></small>
          <p>Setting ID: {idOf(editing)}</p>
        </div>
      </AdminModal>
    </section>
  );
}
