import type {
  NotificationDebugEntry,
  NotificationFeedItem,
  NotificationSettings,
} from '../types';

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

export function getNotificationPermissionStatus(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return await Notification.requestPermission();
}

export interface DeliveryResult {
  ok: boolean;
  httpStatus?: number;
  error?: string;
  detail: string;
}

export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface NotificationPayload {
  title: string;
  body: string;
  category: 'reminder' | 'completion' | 'test';
  fields?: DiscordEmbedField[];
}

export async function sendDiscordNotification(
  webhookUrl: string,
  payload: NotificationPayload
): Promise<DeliveryResult> {
  const url = webhookUrl.trim();
  if (!url) {
    return {
      ok: false,
      error: 'Missing Discord Webhook URL',
      detail: 'Missing Discord Webhook URL',
    };
  }

  const timeStr = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const embedPayload = {
    content: '',
    embeds: [
      {
        title: payload.title,
        description: `\`${payload.body}\``,
        color: 0xa3e635, // #A3E635 cyber-lime strip
        fields: [
          ...(payload.fields ?? []),
          {
            name: 'Type',
            value: `\`${payload.category.toUpperCase()}\``,
            inline: true,
          },
          {
            name: 'Time',
            value: `\`${timeStr}\``,
            inline: true,
          },
        ],
        footer: {
          text: 'Vrushali OS',
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(embedPayload),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData?.message ?? res.statusText ?? 'Webhook error';
      return {
        ok: false,
        httpStatus: res.status,
        error: `HTTP ${res.status}: ${msg}`,
        detail: `HTTP ${res.status}: ${msg}`,
      };
    }
    return {
      ok: true,
      httpStatus: res.status,
      detail: `HTTP ${res.status} OK (Discord embed delivered)`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      error: msg,
      detail: `Network error: ${msg}`,
    };
  }
}

export async function sendNtfyNotification(
  serverUrl: string,
  topic: string,
  payload: {
    title: string;
    body: string;
    category: 'reminder' | 'completion' | 'test';
  }
): Promise<DeliveryResult> {
  const cleanServer = (serverUrl || 'https://ntfy.sh').trim().replace(/\/+$/, '');
  const cleanTopic = topic.trim();
  if (!cleanTopic) {
    return {
      ok: false,
      error: 'Missing ntfy Secret Topic Name',
      detail: 'Missing ntfy Secret Topic Name',
    };
  }

  const priority = payload.category === 'completion' ? 'high' : 'default';
  const tags =
    payload.category === 'completion'
      ? 'white_check_mark,zap'
      : payload.category === 'test'
        ? 'bell'
        : 'clock1';

  try {
    const res = await fetch('/api/notify/ntfy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serverUrl: cleanServer,
        topic: cleanTopic,
        title: payload.title,
        body: payload.body,
        priority,
        tags,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error ?? res.statusText ?? 'ntfy proxy error';
      return {
        ok: false,
        httpStatus: res.status,
        error: `HTTP ${res.status}: ${msg}`,
        detail: `HTTP ${res.status}: ${msg}`,
      };
    }
    return {
      ok: true,
      httpStatus: res.status,
      detail: `HTTP ${res.status} OK (ntfy topic: ${cleanTopic})`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      error: msg,
      detail: `Network error: ${msg}`,
    };
  }
}

export async function dispatchNotification(
  settings: NotificationSettings,
  payload: NotificationPayload
): Promise<{
  feedItem: NotificationFeedItem;
  debugEntries: NotificationDebugEntry[];
}> {
  const now = new Date().toISOString();
  const debugEntries: NotificationDebugEntry[] = [];
  let sentDiscord = false;
  let sentNtfy = false;
  let sentLocal = false;

  // 1. Primary: Discord Webhook
  if (settings.discordEnabled) {
    const res = await sendDiscordNotification(settings.discordWebhookUrl, payload);
    sentDiscord = res.ok;
    debugEntries.push({
      id: `dbg-dc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: now,
      channel: 'discord',
      status: res.ok ? 'sent' : 'failed',
      httpStatus: res.httpStatus,
      detail: `${payload.title} — ${res.detail}`,
    });
  }

  // 2. Optional: ntfy.sh via /api/notify/ntfy
  if (settings.ntfyEnabled) {
    const res = await sendNtfyNotification(settings.ntfyServerUrl, settings.ntfyTopic, payload);
    sentNtfy = res.ok;
    debugEntries.push({
      id: `dbg-ntfy-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: now,
      channel: 'ntfy',
      status: res.ok ? 'sent' : 'failed',
      httpStatus: res.httpStatus,
      detail: `${payload.title} — ${res.detail}`,
    });
  }

  // 3. Browser / PWA Service Worker Notification
  if (settings.browserEnabled) {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      debugEntries.push({
        id: `dbg-br-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: now,
        channel: 'browser',
        status: 'failed',
        detail: `${payload.title} — Notification API unsupported in this browser`,
      });
    } else if (!window.isSecureContext) {
      debugEntries.push({
        id: `dbg-br-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: now,
        channel: 'browser',
        status: 'failed',
        detail: `${payload.title} — Blocked: insecure context (requires HTTPS or localhost)`,
      });
    } else if (Notification.permission !== 'granted') {
      debugEntries.push({
        id: `dbg-br-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: now,
        channel: 'browser',
        status: 'failed',
        detail: `${payload.title} — Permission is "${Notification.permission}" (click Enable Notifications)`,
      });
    } else {
      try {
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg && reg.showNotification) {
          await reg.showNotification(payload.title, {
            body: payload.body,
            icon: '/icon.svg',
            badge: '/icon.svg',
            tag: `vrushali-${payload.category}`,
          });
          sentLocal = true;
          debugEntries.push({
            id: `dbg-br-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            timestamp: now,
            channel: 'browser',
            status: 'sent',
            detail: `${payload.title} — Delivered via ServiceWorker.showNotification()`,
          });
        } else {
          new Notification(payload.title, {
            body: payload.body,
            icon: '/icon.svg',
          });
          sentLocal = true;
          debugEntries.push({
            id: `dbg-br-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            timestamp: now,
            channel: 'browser',
            status: 'sent',
            detail: `${payload.title} — Delivered via window.Notification()`,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Notification dispatch failed';
        debugEntries.push({
          id: `dbg-br-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: now,
          channel: 'browser',
          status: 'failed',
          detail: `${payload.title} — ${msg}`,
        });
      }
    }
  }

  const deliveredCount = [sentDiscord, sentNtfy, sentLocal].filter(Boolean).length;
  const channel: NotificationFeedItem['channel'] =
    deliveredCount > 1
      ? 'multi'
      : sentDiscord
        ? 'discord'
        : sentNtfy
          ? 'ntfy'
          : sentLocal
            ? 'local'
            : 'system';

  return {
    feedItem: {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: payload.title,
      body: payload.body,
      channel,
      category: payload.category,
      timestamp: now,
    },
    debugEntries,
  };
}
