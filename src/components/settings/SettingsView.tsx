import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Download,
  Droplets,
  Eye,
  EyeOff,
  RefreshCw,
  Send,
  Smartphone,
  Terminal,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  getNotificationPermissionStatus,
  requestBrowserNotificationPermission,
  sendDiscordNotification,
  sendNtfyNotification,
} from '../../services/notifications';
import { exportStateJson, parseImportedState } from '../../storage/repository';
import type {
  DevPulseState,
  NotificationDebugEntry,
  NotificationSettings,
} from '../../types';
import { formatTimeShort } from '../../utils/date';
import { Badge, Card, SectionHeader } from '../ui/Primitives';

interface SettingsViewProps {
  state: DevPulseState;
  onUpdateNotificationSettings: (
    updater: (prev: NotificationSettings) => NotificationSettings
  ) => void;
  onSetWaterTarget: (ml: number) => void;
  onSendTestNotification: () => Promise<void>;
  onAppendDebugEntry: (entry: NotificationDebugEntry) => void;
  onImportState: (nextState: DevPulseState) => void;
}

function formatPermissionLabel(perm: NotificationPermission | 'unsupported'): string {
  if (perm === 'granted') return 'Granted';
  if (perm === 'denied') return 'Denied';
  if (perm === 'default') return 'Default';
  return 'Unsupported';
}

function formatChannelLabel(ch: NotificationDebugEntry['channel']): string {
  if (ch === 'discord') return 'Discord';
  if (ch === 'ntfy') return 'ntfy';
  return 'Browser';
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateNotificationSettings,
  onSetWaterTarget,
  onSendTestNotification,
  onAppendDebugEntry,
  onImportState,
}) => {
  const [permStatus, setPermStatus] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionStatus()
  );
  const [showWebhookUrl, setShowWebhookUrl] = useState(false);

  const [discordResult, setDiscordResult] = useState<{
    ok?: boolean;
    message?: string;
    loading?: boolean;
  }>({});

  const [ntfyResult, setNtfyResult] = useState<{
    ok?: boolean;
    message?: string;
    loading?: boolean;
  }>({});

  const [importStatus, setImportStatus] = useState<string>('');
  const importRef = useRef<HTMLInputElement | null>(null);

  const isSecure = typeof window !== 'undefined' ? window.isSecureContext : true;
  const ns = state.notificationSettings;

  // Must be called strictly inside click handler for mobile browsers
  const handleEnableNotificationsClick = async () => {
    const res = await requestBrowserNotificationPermission();
    setPermStatus(res);
    onAppendDebugEntry({
      id: `dbg-perm-${Date.now()}`,
      timestamp: new Date().toISOString(),
      channel: 'browser',
      status: res === 'granted' ? 'sent' : 'failed',
      detail: `Notification.requestPermission() returned "${res}"`,
    });
  };

  const handleTestDiscord = async () => {
    setDiscordResult({ loading: true, message: 'Sending embed to Discord webhook...' });
    const res = await sendDiscordNotification(ns.discordWebhookUrl, {
      title: 'Vrushali OS — Discord Test Alert',
      body: 'Discord webhook is connected! Coding, Workout, Water, Talking Skills, Skincare, and Git Commit alerts will appear here.',
      category: 'test',
    });

    onAppendDebugEntry({
      id: `dbg-dc-test-${Date.now()}`,
      timestamp: new Date().toISOString(),
      channel: 'discord',
      status: res.ok ? 'sent' : 'failed',
      httpStatus: res.httpStatus,
      detail: `Test Notification — ${res.detail}`,
    });

    setDiscordResult({
      loading: false,
      ok: res.ok,
      message: res.detail,
    });
  };

  const handleGenerateRandomTopic = () => {
    const rand = Math.random().toString(36).slice(2, 10);
    onUpdateNotificationSettings((prev) => ({
      ...prev,
      ntfyTopic: `vrushali-os-${rand}`,
    }));
  };

  const handleTestNtfy = async () => {
    setNtfyResult({ loading: true, message: 'Sending push via /api/notify/ntfy...' });
    const res = await sendNtfyNotification(ns.ntfyServerUrl, ns.ntfyTopic, {
      title: 'Vrushali OS — ntfy Test Push',
      body: 'Native ntfy.sh phone push is active!',
      category: 'test',
    });

    onAppendDebugEntry({
      id: `dbg-ntfy-test-${Date.now()}`,
      timestamp: new Date().toISOString(),
      channel: 'ntfy',
      status: res.ok ? 'sent' : 'failed',
      httpStatus: res.httpStatus,
      detail: `Test Push — ${res.detail}`,
    });

    setNtfyResult({
      loading: false,
      ok: res.ok,
      message: res.detail,
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedState(text);
      onImportState(parsed);
      setImportStatus('Backup restored successfully.');
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : 'Invalid backup file.');
    }
  };

  const recentDebugLogs = state.notificationDebugLog.slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
          Settings & Notifications
        </h1>
        <p className="mt-1 text-xs text-[#8E8E98]">
          2-Option Phone Notification System: Discord Webhook (Primary) + Optional ntfy.sh Push + Browser/PWA Alerts
        </p>
      </div>

      {/* Secure Context Warning Banner */}
      {!isSecure && (
        <div className="flex items-start gap-3 rounded-xl border border-[#92400E] bg-[#271C11] p-4 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <div className="font-semibold text-amber-300">
              Insecure Context Detected (HTTP) — Browser Push Disabled
            </div>
            <p className="mt-1 text-amber-200/80">
              Mobile and desktop browsers block Service Workers and Web Push notifications on plain{' '}
              <code className="font-mono">http://</code> URLs (except <code className="font-mono">localhost</code>).
              Serve this app over <strong>HTTPS</strong> for browser notifications, or use{' '}
              <strong>Discord Webhook</strong> / <strong>ntfy.sh</strong> below.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Discord Webhook + ntfy.sh Push */}
        <div className="space-y-5 lg:col-span-6">
          {/* 1. Discord Webhook (Primary) */}
          <Card className="space-y-4">
            <SectionHeader
              title="1. Discord Webhook (Primary)"
              subtitle="Zero backend — sends rich dark-mode embeds directly from the browser"
              right={
                <Badge variant={ns.discordEnabled ? 'cream' : 'zinc'}>
                  <Smartphone className="h-3 w-3" />
                  {ns.discordEnabled ? 'Enabled' : 'Disabled'}
                </Badge>
              }
            />

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#242429] bg-[#0B0B0D] p-3">
              <span className="text-xs font-medium text-[#F5F5F7]">Enable Discord Alerts</span>
              <input
                type="checkbox"
                checked={ns.discordEnabled}
                onChange={(e) =>
                  onUpdateNotificationSettings((prev) => ({
                    ...prev,
                    discordEnabled: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#3B82F6]"
              />
            </label>

            <div>
              <label className="mb-1 block font-mono text-[11px] text-[#8E8E98]">
                DISCORD WEBHOOK URL
              </label>
              <div className="flex gap-2">
                <input
                  type={showWebhookUrl ? 'text' : 'password'}
                  value={ns.discordWebhookUrl}
                  onChange={(e) =>
                    onUpdateNotificationSettings((prev) => ({
                      ...prev,
                      discordWebhookUrl: e.target.value,
                    }))
                  }
                  placeholder="https://discord.com/api/webhooks/..."
                  className="flex-1 rounded-xl border border-[#242429] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowWebhookUrl((s) => !s)}
                  className="rounded-xl border border-[#242429] bg-[#1E1E24] px-3 text-[#8E8E98] hover:text-[#F5F5F7]"
                  aria-label={showWebhookUrl ? 'Hide webhook URL' : 'Show webhook URL'}
                >
                  {showWebhookUrl ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestDiscord}
              disabled={discordResult.loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F4F4F5] px-4 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#2563EB] disabled:opacity-50 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              {discordResult.loading ? 'Sending...' : 'Send Test Notification'}
            </button>

            {discordResult.message && (
              <div
                className={`rounded-xl border p-3 font-mono text-[11px] ${
                  discordResult.ok
                    ? 'border-[#3B82F6] bg-[#1E293B] text-[#F4F4F5]'
                    : discordResult.loading
                      ? 'border-[#242429] bg-[#0B0B0D] text-[#A1A1AA]'
                      : 'border-[#991B1B] bg-[#2A1416] text-red-300'
                }`}
              >
                {discordResult.message}
              </div>
            )}
          </Card>

          {/* 2. Optional ntfy.sh Native Phone Push */}
          <Card className="space-y-4">
            <SectionHeader
              title="2. ntfy.sh Push (Optional Native Phone Push)"
              subtitle="Install the free ntfy app on Android/iOS and subscribe to this exact topic name."
              right={
                <Badge variant={ns.ntfyEnabled ? 'gold' : 'zinc'}>
                  {ns.ntfyEnabled ? 'Enabled' : 'Optional'}
                </Badge>
              }
            />

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#242429] bg-[#0B0B0D] p-3">
              <span className="text-xs font-medium text-[#F5F5F7]">Enable ntfy.sh Alerts</span>
              <input
                type="checkbox"
                checked={ns.ntfyEnabled}
                onChange={(e) =>
                  onUpdateNotificationSettings((prev) => ({
                    ...prev,
                    ntfyEnabled: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#3B82F6]"
              />
            </label>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-mono text-[11px] text-[#8E8E98]">
                  SERVER URL
                </label>
                <input
                  type="url"
                  value={ns.ntfyServerUrl}
                  onChange={(e) =>
                    onUpdateNotificationSettings((prev) => ({
                      ...prev,
                      ntfyServerUrl: e.target.value,
                    }))
                  }
                  placeholder="https://ntfy.sh"
                  className="w-full rounded-xl border border-[#242429] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-[#8E8E98]">
                  SECRET TOPIC NAME
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ns.ntfyTopic}
                    onChange={(e) =>
                      onUpdateNotificationSettings((prev) => ({
                        ...prev,
                        ntfyTopic: e.target.value,
                      }))
                    }
                    placeholder="vrushali-os-secret-topic"
                    className="flex-1 rounded-xl border border-[#242429] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateRandomTopic}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#242429] bg-[#1E1E24] px-3 py-2 text-xs font-medium text-[#F4F4F5] hover:border-[#3B82F6]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#60A5FA]" />
                    Generate
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestNtfy}
              disabled={ntfyResult.loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#242429] bg-[#1E1E24] px-4 py-2.5 text-xs font-semibold text-[#F4F4F5] hover:border-[#3B82F6] disabled:opacity-50 transition-colors"
            >
              <Send className="h-3.5 w-3.5 text-[#60A5FA]" />
              {ntfyResult.loading ? 'Sending...' : 'Send Test ntfy Push'}
            </button>

            {ntfyResult.message && (
              <div
                className={`rounded-xl border p-3 font-mono text-[11px] ${
                  ntfyResult.ok
                    ? 'border-[#3B82F6] bg-[#1E293B] text-[#F4F4F5]'
                    : ntfyResult.loading
                      ? 'border-[#242429] bg-[#0B0B0D] text-[#A1A1AA]'
                      : 'border-[#991B1B] bg-[#2A1416] text-red-300'
                }`}
              >
                {ntfyResult.message}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Browser / PWA Notifications & Schedules */}
        <Card className="lg:col-span-6 space-y-4">
          <SectionHeader
            title="3. Browser / PWA Notifications & Schedule"
            subtitle="Uses ServiceWorker.showNotification() with in-app toast fallback"
            right={
              <Badge
                variant={
                  permStatus === 'granted'
                    ? 'cream'
                    : permStatus === 'denied' || permStatus === 'unsupported'
                      ? 'red'
                      : 'amber'
                }
              >
                Permission: {formatPermissionLabel(permStatus)}
              </Badge>
            }
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#242429] bg-[#0B0B0D] p-3">
            <label className="flex items-center gap-2.5 text-xs font-medium text-[#F5F5F7]">
              <input
                type="checkbox"
                checked={ns.browserEnabled}
                onChange={(e) =>
                  onUpdateNotificationSettings((prev) => ({
                    ...prev,
                    browserEnabled: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#3B82F6]"
              />
              Enable Browser / PWA Alerts
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleEnableNotificationsClick}
                className="rounded-lg border border-[#3B82F6] bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-[#F4F4F5] hover:bg-[#2B2B36]"
              >
                Enable Notifications
              </button>
              <button
                type="button"
                onClick={onSendTestNotification}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#242429] bg-[#1E1E24] px-3 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#3B82F6]"
              >
                <Bell className="h-3.5 w-3.5 text-[#60A5FA]" />
                Test Alert
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#8E8E98]">
              Scheduled Habit Reminders (Editable)
            </div>
            {(
              [
                { key: 'morningStart', label: 'Morning Start + Water Reminder' },
                { key: 'skincareAM', label: 'Morning Oily-Skin Routine + Warm Water' },
                { key: 'preWorkout', label: 'Pre-Workout Heads-Up' },
                { key: 'postWorkoutMeal', label: 'Shower & Post-Workout Meal' },
                { key: 'skincarePostWorkout', label: 'Post-Workout Face Wash & Rinse' },
                { key: 'lunchCheckin', label: 'Lunch Check-In' },
                { key: 'talkingPractice', label: 'Talking Skills Upload Reminder' },
                { key: 'gitCommitEvening', label: 'Daily Git Commit Reminder' },
                { key: 'skincareNight', label: 'Night Skincare + Pillowcase Prep' },
                { key: 'sleepWindDown', label: 'Wind Down & Sleep Summary' },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-[#242429] bg-[#0B0B0D] px-3 py-2"
              >
                <span className="text-xs text-[#F5F5F7]">{item.label}</span>
                <input
                  type="time"
                  value={ns.reminders[item.key]}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateNotificationSettings((prev) => ({
                      ...prev,
                      reminders: { ...prev.reminders, [item.key]: val },
                    }));
                  }}
                  className="rounded-lg border border-[#242429] bg-[#141417] px-2 py-1 font-mono text-xs text-[#F4F4F5] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            ))}
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#242429] bg-[#0B0B0D] px-3 py-2.5">
              <span className="text-xs text-[#F5F5F7]">
                Hourly Posture & Jaw/Eye Reset (2–5 PM & 7–9 PM)
              </span>
              <input
                type="checkbox"
                checked={ns.reminders.postureHourlyEnabled}
                onChange={(e) =>
                  onUpdateNotificationSettings((prev) => ({
                    ...prev,
                    reminders: { ...prev.reminders, postureHourlyEnabled: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#3B82F6]"
              />
            </label>
          </div>

          <div className="space-y-2 pt-2">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#8E8E98]">
              Check-In &amp; Session Alerts (/log)
            </div>
            {(
              [
                {
                  key: 'studyCheckInOut',
                  label: 'Study Check-In & Check-Out (with session duration)',
                },
                {
                  key: 'longBreakWarning',
                  label: 'Long Break Warning (if study break exceeds 20 min)',
                },
                {
                  key: 'mealCheckOut',
                  label: 'Lunch & Dinner Check-Out Confirmation',
                },
              ] as const
            ).map((item) => {
              const alerts = ns.checkInAlerts ?? {
                studyCheckInOut: true,
                longBreakWarning: true,
                mealCheckOut: true,
              };
              return (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-[#1F1F24] bg-[#0A0A0C] px-3 py-2.5"
                >
                  <span className="text-xs text-[#F5F5F7]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={alerts[item.key]}
                    onChange={(e) =>
                      onUpdateNotificationSettings((prev) => ({
                        ...prev,
                        checkInAlerts: {
                          studyCheckInOut: prev.checkInAlerts?.studyCheckInOut ?? true,
                          longBreakWarning: prev.checkInAlerts?.longBreakWarning ?? true,
                          mealCheckOut: prev.checkInAlerts?.mealCheckOut ?? true,
                          [item.key]: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-[#A3E635]"
                  />
                </label>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Live Notification Debug Log (Last 10 attempts) */}
      <Card>
        <SectionHeader
          title="Live Notification Debug Log"
          subtitle="Last 10 delivery attempts across Discord, ntfy, and Browser"
          right={
            <Badge variant="zinc">
              <Terminal className="h-3 w-3" />
              {recentDebugLogs.length}/10 logged
            </Badge>
          }
        />
        {recentDebugLogs.length === 0 ? (
          <div className="rounded-xl border border-[#242429] bg-[#0B0B0D] p-6 text-center font-mono text-xs text-[#8E8E98]">
            No notification attempts recorded yet. Click "Send Test Notification" above.
          </div>
        ) : (
          <div className="space-y-2">
            {recentDebugLogs.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-1.5 rounded-xl border border-[#242429] bg-[#0B0B0D] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  {entry.status === 'sent' ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      <span className="text-[#F5F5F7] font-semibold">
                        {formatChannelLabel(entry.channel)}
                      </span>
                      <span
                        className={
                          entry.status === 'sent' ? 'text-[#F4F4F5]' : 'text-red-400'
                        }
                      >
                        [{entry.status.toUpperCase()}]
                      </span>
                      {entry.httpStatus !== undefined && (
                        <span className="text-[#8E8E98]">HTTP {entry.httpStatus}</span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
                      {entry.detail}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#8E8E98] shrink-0">
                  {formatTimeShort(entry.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Water Target + JSON Backup */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <SectionHeader
            title="Daily Water Goal"
            subtitle="Default 1,000 ml (1 L), adjustable up to 3,000 ml (3 L)"
            right={
              <Badge variant="gold">
                <Droplets className="h-3 w-3" />
                {state.waterTargetMl} ml
              </Badge>
            }
          />
          <input
            type="range"
            min={1000}
            max={3000}
            step={250}
            value={state.waterTargetMl}
            onChange={(e) => onSetWaterTarget(Number(e.target.value))}
            className="w-full accent-[#3B82F6]"
          />
          <div className="mt-1 flex justify-between font-mono text-[11px] text-[#8E8E98]">
            <span>1,000 ml (1 L)</span>
            <span>2,000 ml (2 L)</span>
            <span>3,000 ml (3 L)</span>
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Local Data Backup & Restore"
            subtitle="Export your progress, notes, and logs as JSON or restore from a backup"
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportStateJson(state)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F4F5] px-3.5 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-[#2563EB]"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON Backup
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#242429] bg-[#1E1E24] px-3.5 py-2 text-xs font-medium text-[#F5F5F7] hover:border-[#3B82F6]"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON Backup
            </button>
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
          {importStatus && (
            <p className="mt-2 font-mono text-xs text-[#F4F4F5]">{importStatus}</p>
          )}
        </Card>
      </div>
    </div>
  );
};
