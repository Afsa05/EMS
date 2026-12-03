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
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

export default function SettingsPage() {
  const { hasPermission, setAppName } = useAuth();
  const { setTheme } = useTheme();
  const toast = useToast();

  const canEdit = hasPermission('settings', 'edit');

  const [appNameInput, setAppNameInput] = useState('TeamHub');
  const [defaultTheme, setDefaultTheme] = useState('light');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const res = await getSettingsApi();
        const s = res.data?.settings;
        if (s) {
          setAppNameInput(s.appName || 'TeamHub');
          setDefaultTheme(s.defaultTheme || 'light');
          setAppName(s.appName || 'TeamHub');
        }
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load settings'));
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, [setAppName, toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!appNameInput.trim()) {
      errs.appName = 'Application name is required';
    } else if (appNameInput.trim().length < 2) {
      errs.appName = 'Application name must be at least 2 characters';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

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

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading settings..." />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure global application branding and default theme preferences.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Input
            label="Application Name"
            name="appName"
            required
            disabled={!canEdit}
            value={appNameInput}
            onChange={(e) => {
              setAppNameInput(e.target.value);
              if (errors.appName) setErrors({ ...errors, appName: '' });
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
    </div>
  );
}
