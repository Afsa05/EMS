import { useEffect, useState } from 'react';
import { Save, Shield, UserCircle } from 'lucide-react';
import { getProfileApi, updateProfileApi } from '../api/profileApi';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { DEPARTMENTS } from '../utils/constants';
import { extractApiError, extractFieldErrors, isValidPhone } from '../utils/validators';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

export default function ProfilePage() {
  const { setUser, hasPermission } = useAuth();
  const toast = useToast();
  const canEdit = hasPermission('profile', 'edit');

  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [phone, setPhone] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const res = await getProfileApi();
        const u = res.data?.user;
        if (u) {
          setProfile(u);
          setName(u.name || '');
          setDepartment(u.department || 'Engineering');
          setPhone(u.phone || '');
        }
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load profile'));
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [toast]);

  const validate = () => {
    const errs = {};
    if (!name.trim()) {
      errs.name = 'Name is required';
    } else if (name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters';
    }

    if (!isValidPhone(phone)) {
      errs.phone = 'Please enter a valid phone number';
    }

    if (newPassword || currentPassword || confirmPassword) {
      if (!currentPassword) {
        errs.currentPassword = 'Current password is required to change your password';
      }
      if (!newPassword) {
        errs.newPassword = 'New password is required';
      } else if (newPassword.length < 6) {
        errs.newPassword = 'New password must be at least 6 characters';
      }
      if (newPassword !== confirmPassword) {
        errs.confirmPassword = 'Passwords do not match';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        department,
        phone: phone.trim(),
      };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const res = await updateProfileApi(payload);
      const updated = res.data?.user;
      if (updated) {
        setProfile(updated);
        setUser(updated);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Profile updated successfully.');
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
      toast.error(extractApiError(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading profile..." />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          View your account details and update your personal information.
        </p>
      </div>

      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <UserCircle className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{profile?.name}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{profile?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <Badge color="indigo">{profile?.role?.name || 'Member'}</Badge>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6 pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              name="name"
              required
              disabled={!canEdit}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
              error={errors.name}
            />

            <Input
              label="Email Address"
              name="email"
              value={profile?.email || ''}
              disabled
              hint="Email cannot be changed here."
            />

            <Select
              label="Department"
              name="department"
              disabled={!canEdit}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
            />

            <Input
              label="Phone Number"
              name="phone"
              disabled={!canEdit}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (errors.phone) setErrors({ ...errors, phone: '' });
              }}
              error={errors.phone}
              placeholder="+1 555-0100"
            />

            <Input
              label="Assigned Role"
              name="role"
              value={profile?.role?.name || ''}
              disabled
              hint="You cannot change your own role."
            />
          </div>

          {canEdit && (
            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Change Password (Optional)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Leave these fields blank if you do not want to change your password.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Current Password"
                  name="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (errors.currentPassword) setErrors({ ...errors, currentPassword: '' });
                  }}
                  error={errors.currentPassword}
                />
                <Input
                  label="New Password"
                  name="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (errors.newPassword) setErrors({ ...errors, newPassword: '' });
                  }}
                  error={errors.newPassword}
                />
                <Input
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: '' });
                  }}
                  error={errors.confirmPassword}
                />
              </div>
            </div>
          )}

          {canEdit && (
            <div className="flex justify-end pt-2">
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" />
                Save Profile
              </Button>
            </div>
          )}
        </form>
      </Card>
    </div>
  );
}
