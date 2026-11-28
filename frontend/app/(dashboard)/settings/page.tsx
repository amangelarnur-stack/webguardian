'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Bell,
  Sliders,
  ShieldAlert,
  Save,
  Loader2,
  Trash2,
  KeyRound,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuth();

  // Profile state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);

  // Notification preferences state
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [sslExpiryAlerts, setSslExpiryAlerts] = useState(true);
  const [dnsChangeAlerts, setDnsChangeAlerts] = useState(true);
  const [contentChangeAlerts, setContentChangeAlerts] = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsFeedback, setPrefsFeedback] = useState<string | null>(null);

  // Alert defaults state
  const [defaultInterval, setDefaultInterval] = useState('300');
  const [responseThresholdMs, setResponseThresholdMs] = useState('2000');
  const [sslWarningDays, setSslWarningDays] = useState('14');
  const [defaultsSaving, setDefaultsSaving] = useState(false);
  const [defaultsFeedback, setDefaultsFeedback] = useState<string | null>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Delete account modal
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileFeedback(null);
    try {
      await api.put('/users/me', { name: name.trim(), email: email.trim() });
      setProfileFeedback('Profile details saved.');
    } catch (err) {
      setProfileFeedback(
        err instanceof Error ? err.message : 'Unable to update profile.'
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePrefsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefsSaving(true);
    setPrefsFeedback(null);
    try {
      await api.put('/users/me/notifications', {
        emailAlerts,
        sslExpiryAlerts,
        dnsChangeAlerts,
        contentChangeAlerts,
        weeklyDigest,
      });
      setPrefsFeedback('Notification preferences updated.');
    } catch (err) {
      setPrefsFeedback(
        err instanceof Error ? err.message : 'Unable to save preferences.'
      );
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleDefaultsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setDefaultsSaving(true);
    setDefaultsFeedback(null);
    try {
      await api.put('/users/me/alert-defaults', {
        defaultCheckInterval: Number(defaultInterval),
        responseThresholdMs: Number(responseThresholdMs),
        sslWarningDays: Number(sslWarningDays),
      });
      setDefaultsFeedback('Alert defaults updated.');
    } catch (err) {
      setDefaultsFeedback(
        err instanceof Error ? err.message : 'Unable to save alert defaults.'
      );
    } finally {
      setDefaultsSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 8) {
      setPasswordFeedback({
        type: 'error',
        message: 'New password must be at least 8 characters.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'New passwords do not match.',
      });
      return;
    }

    setPasswordSaving(true);
    try {
      await api.put('/users/me/password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({
        type: 'success',
        message: 'Password updated successfully.',
      });
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to update password.',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await api.delete('/users/me');
      await logout?.();
      router.replace('/login');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <DashboardHeader
        title="Settings"
        description="Manage your profile, notification channels, default alert thresholds, and account security."
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Settings' },
        ]}
      />

      {/* Profile Section */}
      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <User className="h-4 w-4 text-blue-600" />
            Profile Information
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Update your personal name and contact email address
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full Name</Label>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email Address</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jane@company.com"
                  required
                />
              </div>
            </div>

            {profileFeedback && (
              <p className="text-xs font-medium text-blue-600">
                {profileFeedback}
              </p>
            )}

            <Button
              type="submit"
              disabled={profileSaving}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              {profileSaving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Bell className="h-4 w-4 text-blue-600" />
            Notification Preferences
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Choose which monitoring events send notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePrefsSave} className="space-y-4">
            <div className="divide-y divide-slate-100">
              <div className="flex items-center justify-between py-3 first:pt-0">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Downtime Email Alerts
                  </p>
                  <p className="text-xs text-slate-500">
                    Send an immediate email when a monitored site goes offline
                  </p>
                </div>
                <Switch
                  checked={emailAlerts}
                  onCheckedChange={setEmailAlerts}
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    SSL Certificate Expiry Warnings
                  </p>
                  <p className="text-xs text-slate-500">
                    Notify before an SSL/TLS certificate nears expiration
                  </p>
                </div>
                <Switch
                  checked={sslExpiryAlerts}
                  onCheckedChange={setSslExpiryAlerts}
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    DNS Record Changes
                  </p>
                  <p className="text-xs text-slate-500">
                    Alert when A, AAAA, CNAME, MX, or TXT records change
                  </p>
                </div>
                <Switch
                  checked={dnsChangeAlerts}
                  onCheckedChange={setDnsChangeAlerts}
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Page Content Modifications
                  </p>
                  <p className="text-xs text-slate-500">
                    Alert when monitored HTML snapshot hashes diverge
                  </p>
                </div>
                <Switch
                  checked={contentChangeAlerts}
                  onCheckedChange={setContentChangeAlerts}
                />
              </div>

              <div className="flex items-center justify-between py-3 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Weekly Uptime Digest
                  </p>
                  <p className="text-xs text-slate-500">
                    Receive a summary report every Monday morning
                  </p>
                </div>
                <Switch
                  checked={weeklyDigest}
                  onCheckedChange={setWeeklyDigest}
                />
              </div>
            </div>

            {prefsFeedback && (
              <p className="text-xs font-medium text-blue-600">
                {prefsFeedback}
              </p>
            )}

            <Button
              type="submit"
              disabled={prefsSaving}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              {prefsSaving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Preferences
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Alert Defaults */}
      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Sliders className="h-4 w-4 text-blue-600" />
            Alert Defaults
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Default thresholds applied when adding new websites
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleDefaultsSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="default-interval">Default Check Interval</Label>
                <Select
                  value={defaultInterval}
                  onValueChange={setDefaultInterval}
                >
                  <SelectTrigger id="default-interval">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="60">1 minute</SelectItem>
                    <SelectItem value="300">5 minutes</SelectItem>
                    <SelectItem value="600">10 minutes</SelectItem>
                    <SelectItem value="1800">30 minutes</SelectItem>
                    <SelectItem value="3600">1 hour</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="latency-threshold">
                  Slow Response Threshold (ms)
                </Label>
                <Input
                  id="latency-threshold"
                  type="number"
                  min={100}
                  max={30000}
                  value={responseThresholdMs}
                  onChange={(e) => setResponseThresholdMs(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ssl-warning-days">
                  SSL Warning Lead Time (days)
                </Label>
                <Input
                  id="ssl-warning-days"
                  type="number"
                  min={1}
                  max={90}
                  value={sslWarningDays}
                  onChange={(e) => setSslWarningDays(e.target.value)}
                />
              </div>
            </div>

            {defaultsFeedback && (
              <p className="text-xs font-medium text-blue-600">
                {defaultsFeedback}
              </p>
            )}

            <Button
              type="submit"
              disabled={defaultsSaving}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              {defaultsSaving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Alert Defaults
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Account Security & Danger Zone */}
      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-blue-600" />
            Account & Security
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Update your password or permanently delete your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <KeyRound className="h-4 w-4 text-slate-500" />
              Change Password
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="current-password">Current Password</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            {passwordFeedback && (
              <p
                className={
                  passwordFeedback.type === 'error'
                    ? 'text-xs font-medium text-rose-600'
                    : 'text-xs font-medium text-emerald-600'
                }
              >
                {passwordFeedback.message}
              </p>
            )}

            <Button
              type="submit"
              variant="outline"
              disabled={passwordSaving}
            >
              {passwordSaving && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Password
            </Button>
          </form>

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="text-sm font-semibold text-rose-700">
                Delete Account
              </h4>
              <p className="text-xs text-slate-500">
                Permanently delete your WebGuardian account, monitored websites,
                and historical reports.
              </p>
            </div>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setDeleteDialogOpen(true)}
              className="shrink-0"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your WebGuardian account?</DialogTitle>
            <DialogDescription>
              This action is irreversible. All websites, monitoring checks, and
              alert history will be permanently removed. Type{' '}
              <strong className="text-slate-900">DELETE</strong> to confirm.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            <Input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setDeleteConfirmText('');
              }}
              disabled={deletingAccount}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteConfirmText !== 'DELETE' || deletingAccount}
              onClick={handleDeleteAccount}
            >
              {deletingAccount && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Confirm Account Deletion
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
