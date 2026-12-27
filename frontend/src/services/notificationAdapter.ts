export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported'

export interface ReminderNotificationPayload {
  noteId: string
  scheduleId: string
  title: string
  body: string
  isMissed: boolean
  scheduledAt: string
}

/**
 * Decoupled notification contract.
 * Replace `browserNotificationAdapter` with an Electron native notification adapter
 * in future desktop sprints without rewriting reminder scheduling logic.
 */
export interface NotificationAdapter {
  readonly name: string
  getPermission: () => NotificationPermissionState
  requestPermission: () => Promise<NotificationPermissionState>
  send: (payload: ReminderNotificationPayload, onSelect?: () => void) => boolean
}

function getNotificationConstructor(): typeof Notification | null {
  if (typeof window === 'undefined') return null
  if (!('Notification' in window)) return null
  const candidate = window.Notification
  return typeof candidate === 'function' ? candidate : null
}

export const browserNotificationAdapter: NotificationAdapter = {
  name: 'browser-notification',

  getPermission(): NotificationPermissionState {
    const Notif = getNotificationConstructor()
    if (!Notif) return 'unsupported'
    const perm = Notif.permission
    if (perm === 'granted' || perm === 'denied' || perm === 'default') return perm
    return 'unsupported'
  },

  async requestPermission(): Promise<NotificationPermissionState> {
    const Notif = getNotificationConstructor()
    if (!Notif) return 'unsupported'
    try {
      const result = await Notif.requestPermission()
      if (result === 'granted' || result === 'denied' || result === 'default') return result
      return 'unsupported'
    } catch {
      return 'denied'
    }
  },

  send(payload: ReminderNotificationPayload, onSelect?: () => void): boolean {
    const Notif = getNotificationConstructor()
    if (!Notif || Notif.permission !== 'granted') return false
    try {
      const notification = new Notif(payload.title, {
        body: payload.body,
        tag: `stikin-note-${payload.noteId}-${payload.scheduleId}`,
        icon: '/icons/icon-192x192.png',
      })
      notification.onclick = () => {
        try {
          window.focus()
        } catch {
          // ignore focus restrictions
        }
        onSelect?.()
        notification.close()
      }
      return true
    } catch {
      return false
    }
  },
}

export const notificationAdapter: NotificationAdapter = browserNotificationAdapter
