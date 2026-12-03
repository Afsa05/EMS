import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { getSettingsApi, updateSettingsApi } from '../api/settingsApi';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';
import { extractApiError, extractFieldErrors } from '../utils/validators';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import PageHeader from '../components/ui/PageHeader';
import Select from '../components/ui/Select';
import Skeleton from '../components/ui/Skeleton';

export default function SettingsPage() {
  const { hasPermission, setAppName } = useAuth();
  const { setTheme } = useTheme();
  const toast = useToast();

  const canEdit = hasPermission('settings', 'edit');

  const [appNameInput, setAppNameInput] = useState('TeamHub');
  const [defaultTheme, setDefaultTheme] = useState('light');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getSettingsApi();
      const s = res.data?.settings;
      if (s) {
        setAppNameInput(s.appName || 'TeamHub');
        setDefaultTheme(s.defaultTheme || 'light');
        setAppName(s.appName || 'TeamHub');
      }
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load settings');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const validateAppName = (value) => {
    if (!value.trim()) return 'Application name is required';
    if (value.trim().length < 2) return 'Application name must be at least 2 characters';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validateAppName(appNameInput);
    setErrors(err ? { appName: err } : {});
    if (err) return;

    setSaving(true);
    try {
      const res = await updateSettingsApi({
        appName: appNameInput.trim(),
        defaultTheme,
      });
      const updated = res.data?.settings;
      if (updated) {
        setAppName(updated.appName);
        document.title = `${updated.appName} — Role-Based Access Management`;
        setTheme(updated.defaultTheme);
      }
      toast.success('Application settings saved.');
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs);
      }
      toast.error(extractApiError(err, 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Configure global application branding and default theme preferences."
        breadcrumbs={[{ label: 'Settings' }]}
      />

      {loading ? (
        <Card className="space-y-5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-9 w-32 ml-auto" />
        </Card>
      ) : error ? (
        <Card className="text-center py-10">
          <p className="text-sm text-rose-600 dark:text-rose-400 mb-3">{error}</p>
          <Button onClick={loadSettings}>Retry</Button>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <Input
              label="Application Name"
              name="appName"
              required
              disabled={!canEdit}
              value={appNameInput}
              onBlur={() => setErrors({ ...errors, appName: validateAppName(appNameInput) })}
              onChange={(e) => {
                const val = e.target.value;
                setAppNameInput(val);
                if (errors.appName) setErrors({ ...errors, appName: validateAppName(val) });
              }}
              error={errors.appName}
              placeholder="TeamHub"
            />

            <Select
              label="Default Theme"
              name="defaultTheme"
              disabled={!canEdit}
              value={defaultTheme}
              onChange={(e) => setDefaultTheme(e.target.value)}
              options={[
                { value: 'light', label: 'Light Mode' },
                { value: 'dark', label: 'Dark Mode' },
              ]}
            />

            {canEdit ? (
              <div className="flex justify-end pt-2">
                <Button type="submit" loading={saving}>
                  <Save className="h-4 w-4" />
                  Save Settings
                </Button>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                You have view-only access to application settings.
              </p>
            )}
          </form>
        </Card>
      )}
    </div>
  );
}
