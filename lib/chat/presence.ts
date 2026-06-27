import { createClient } from "@/lib/supabase/client"

const PRESENCE_CHANNEL = "online-users"

type PresenceChannel = ReturnType<ReturnType<typeof createClient>["channel"]>

let sharedChannel: PresenceChannel | null = null
let refCount = 0

function getSharedChannel() {
  if (!sharedChannel) {
    const supabase = createClient()
    sharedChannel = supabase.channel(PRESENCE_CHANNEL, {
      config: { presence: { key: "" } },
    })
    sharedChannel.subscribe()
  }
  return sharedChannel
}

function release() {
  refCount = Math.max(0, refCount - 1)
  if (refCount === 0 && sharedChannel) {
    const supabase = createClient()
    supabase.removeChannel(sharedChannel)
    sharedChannel = null
  }
}

/**
 * Marks this user as online on the shared presence channel. Call once
 * per session (e.g. from a top-level provider) and keep the returned
 * cleanup around for as long as the user is signed in.
 */
export function joinPresence(userId: string) {
  const channel = getSharedChannel()
  refCount++

  channel.track({ user_id: userId, online_at: new Date().toISOString() })

  return () => release()
}

/**
 * Subscribes to the shared presence channel and calls back with the set
 * of currently-online user IDs whenever presence changes.
 */
export function subscribeToOnlineUsers(onChange: (onlineIds: Set<string>) => void) {
  const channel = getSharedChannel()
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

  channel
    .on("presence", { event: "sync" }, emit)
    .on("presence", { event: "join" }, emit)
    .on("presence", { event: "leave" }, emit)

  emit()

  return () => release()
}
