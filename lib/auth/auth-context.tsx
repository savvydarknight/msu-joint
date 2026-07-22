"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { joinPresence } from "@/lib/chat/presence"
import type { Session, User } from "@supabase/supabase-js"
import type { BuyerProfile } from "@/lib/db/types"

type AuthContextType = {
  user: BuyerProfile | null
  session: Session | null
  loading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>
  register: (data: { name: string; email: string; password: string }) => Promise<{ success: boolean; message?: string; requiresVerification?: boolean }>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function toProfile(user: User, profile: Partial<BuyerProfile>): BuyerProfile {
  return {
    id: user.id,
    email: user.email ?? undefined,
    name: profile.name ?? user.email?.split("@")[0] ?? "Buyer",
    username: profile.username,
    phone: profile.phone,
    whatsapp: profile.whatsapp,
    location: profile.location,
    bio: profile.bio,
    avatar_url: profile.avatar_url,
    role: (profile.role as BuyerProfile["role"]) ?? "buyer",
    created_at: profile.created_at,
    updated_at: profile.updated_at,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<BuyerProfile | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  async function loadProfile(authUser: User) {
    const { data: profile } = await supabase.from("profiles").select("*").eq("id", authUser.id).single()

    if (!profile || profile.role !== "buyer" || profile.is_banned) {
      await supabase.auth.signOut()
      setUser(null)
      setSession(null)
      return
    }

    setUser(toProfile(authUser, profile))
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session?.user) {
        loadProfile(session.user).finally(() => setLoading(false))
      } else {
        setLoading(false)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session?.user) loadProfile(session.user)
      else setUser(null)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) return

    const ping = () => {
      supabase
        .from("profiles")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", user.id)
        .then(({ error }) => {
          if (error) console.warn("last_seen_at heartbeat failed:", error.message)
        })
    }

    ping()
    const interval = setInterval(ping, 60_000)

    const onVisible = () => {
      if (document.visibilityState === "visible") ping()
    }
    document.addEventListener("visibilitychange", onVisible)

    let leavePresence = () => {}
    try {
      leavePresence = joinPresence(user.id)
    } catch (err) {
      console.warn("Presence join failed:", err)
    }

    return () => {
      clearInterval(interval)
      document.removeEventListener("visibilitychange", onVisible)
      leavePresence()
    }
  }, [user?.id])

  const login = async (email: string, password: string) => {
    setLoading(true)
    try {
      try {
        const lockoutRes = await fetch("/api/auth/check-lockout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        })
        const lockout = await lockoutRes.json()
        if (lockout.locked) {
          const minutes = Math.ceil((lockout.retryAfterSeconds || 60) / 60)
          return {
            success: false,
            message: `Too many failed attempts. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
          }
        }
      } catch {
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password })

      fetch("/api/auth/record-attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, success: !error }),
      }).catch(() => {})

      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          return {
            success: false,
            message: "Please confirm your email before logging in — check your inbox for the confirmation link.",
          }
        }
        if (error.message.toLowerCase().includes("rate limit")) {
          return { success: false, message: "Too many attempts. Please wait a while before trying again." }
        }
        return { success: false, message: "Invalid email or password." }
      }

      const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single()

      if (!profile || profile.role !== "buyer") {
        await supabase.auth.signOut()
        return { success: false, message: "This account isn't a buyer account. Sellers should use the seller dashboard." }
      }

      if (profile.is_banned) {
        await supabase.auth.signOut()
        return { success: false, message: "This account has been disabled. Contact support if you think this is a mistake." }
      }

      return { success: true }
    } finally {
      setLoading(false)
    }
  }

  const register = async (data: { name: string; email: string; password: string }) => {
    setLoading(true)
    try {
      const { data: signUpData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: { data: { name: data.name, role: "buyer" } },
      })
      if (error) {
        let message = error.message
        if (!message || !message.trim() || message === "{}") {
          message = "Registration failed. Please check your details and try again."
        } else if (message.toLowerCase().includes("already registered")) {
          message = "An account with that email already exists."
        } else if (message.toLowerCase().includes("rate limit")) {
          message = "Too many attempts. Please wait a while before trying again."
        }
        return { success: false, message }
      }

      let session = signUpData.session

      if (!session) {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        })
        if (signInError) {
          return { success: false, message: "Account created. Please log in to verify your email." }
        }
        session = signInData.session
      }

      return { success: true, requiresVerification: !session?.user?.email_confirmed_at }
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setSession(null)
    router.push("/")
  }

  const refreshProfile = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (authUser) await loadProfile(authUser)
  }

  return (
    <AuthContext.Provider value={{ user, session, loading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) throw new Error("useAuth must be used within an AuthProvider")
  return context
}
