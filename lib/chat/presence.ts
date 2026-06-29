import { createClient } from "@/lib/supabase/client"

const PRESENCE_CHANNEL = "online-users"

type PresenceChannel = ReturnType<ReturnType<typeof createClient>["channel"]>

let sharedChannel: PresenceChannel | null = null
let subscribed = false
let refCount = 0
const pendingTracks: Array<() => void> = []
const listeners = new Set<() => void>()
const activeUserIds = new Set<string>()

function trackAll() {
  if (!sharedChannel) return
  activeUserIds.forEach((userId) => {
    sharedChannel!.track({ user_id: userId, online_at: new Date().toISOString() })
  })
}

let heartbeatInterval: ReturnType<typeof setInterval> | null = null

function ensureHeartbeat() {
  if (heartbeatInterval) return
  heartbeatInterval = setInterval(() => {
    if (subscribed) trackAll()
  }, 25_000)
}

function clearHeartbeat() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }
}

function ensureChannel() {
  if (sharedChannel) return sharedChannel

  const supabase = createClient()
  sharedChannel = supabase.channel(PRESENCE_CHANNEL, {
    config: { presence: { key: "" } },
  })

  // All "on" listeners must be registered before subscribe() is called.
  // A single shared "sync" handler fans out to every consumer added via
  // subscribeToOnlineUsers, so later callers never need to call .on()
  // again on an already-subscribed channel.
  sharedChannel.on("presence", { event: "sync" }, () => {
    listeners.forEach((fn) => fn())
  })

  sharedChannel.subscribe((status) => {
    if (status === "SUBSCRIBED") {
      // This fires on the initial subscribe AND again after the realtime
      // client silently reconnects (e.g. after a network blip or the tab
      // coming back from background). Presence state is not preserved
      // across a reconnect, so we must re-announce every active user
      // each time, not just once.
      subscribed = true
      pendingTracks.forEach((fn) => fn())
      pendingTracks.length = 0
      trackAll()
      listeners.forEach((fn) => fn())
    } else {
      subscribed = false
    }
  })

  return sharedChannel
}

function release(userId?: string) {
  if (userId) activeUserIds.delete(userId)
  refCount = Math.max(0, refCount - 1)
  if (refCount === 0 && sharedChannel) {
    const supabase = createClient()
    supabase.removeChannel(sharedChannel)
    sharedChannel = null
    subscribed = false
    pendingTracks.length = 0
    listeners.clear()
    activeUserIds.clear()
    clearHeartbeat()
  }
}

/**
 * Marks this user as online on the shared presence channel. Call once
 * per session (e.g. from a top-level provider) and keep the returned
 * cleanup around for as long as the user is signed in.
 */
export function joinPresence(userId: string) {
  const channel = ensureChannel()
  refCount++
  activeUserIds.add(userId)
  ensureHeartbeat()

  const doTrack = () => {
    channel.track({ user_id: userId, online_at: new Date().toISOString() })
  }

  if (subscribed) doTrack()
  else pendingTracks.push(doTrack)

  return () => release(userId)
}

/**
 * Subscribes to the shared presence channel and calls back with the set
 * of currently-online user IDs whenever presence changes.
 */
export function subscribeToOnlineUsers(onChange: (onlineIds: Set<string>) => void) {
  const channel = ensureChannel()
  refCount++

  const emit = () => {
    const state = channel.presenceState()
    const ids = new Set<string>()
    Object.values(state).forEach((presences: any[]) => {
      presences.forEach((p) => {
        if (p.user_id) ids.add(p.user_id)
      })
    })
    onChange(ids)
  }

  listeners.add(emit)
  if (subscribed) emit()

  return () => {
    listeners.delete(emit)
    release()
  }
}
