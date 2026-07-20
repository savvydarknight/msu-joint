"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, Check, Loader2, Upload, User as UserIcon, ArrowLeft } from "lucide-react"
import { useAuth } from "@/lib/auth/auth-context"
import { createClient } from "@/lib/supabase/client"
import { uploadAvatar } from "@/lib/supabase/avatar"
import { ChangeEmailDialog } from "@/components/change-email-dialog"
import { isValidKenyanPhone, normalizeKenyanPhone } from "@/lib/phone"

export default function EditProfilePage() {
  const router = useRouter()
  const { user, loading, refreshProfile } = useAuth()
  const supabase = createClient()

  const [isSaving, setIsSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    phone: "",
    whatsapp: "",
    location: "",
    bio: "",
    avatar_url: "",
  })

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function validateField(name: string, value: string): string | null {
    switch (name) {
      case "name":
        if (!value.trim()) return "Name is required"
        if (value.trim().length < 2) return "Name is too short"
        if (value.length > 80) return "Name is too long"
        if (!/^[\p{L}\p{M}\s.'-]+$/u.test(value)) return "Name has unusual characters"
        return null
      case "username":
        if (!value) return null
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(value)) return "3-20 letters, numbers, or underscores"
        return null
      case "phone":
      case "whatsapp":
        if (!value.trim()) return null
        if (!isValidKenyanPhone(value)) return "Enter a valid number, e.g. 0712345678"
        return null
      case "location":
        if (value.length > 100) return "Keep it under 100 characters"
        return null
      case "bio":
        if (value.length > 500) return "Keep it under 500 characters"
        return null
      default:
        return null
    }
  }

  type FieldLock = {
    editable: boolean
    cooldown_until: string | null
    admin_locked_forever: boolean
    admin_locked_until: string | null
    admin_note: string | null
  }
  const [fieldLocks, setFieldLocks] = useState<Record<string, FieldLock>>({})

  useEffect(() => {
    if (!user) return
    supabase
      .rpc("get_profile_field_locks", { p_user_id: user.id })
      .then(({ data }) => {
        if (!data) return
        const map: Record<string, FieldLock> = {}
        for (const row of data as any[]) {
          map[row.field_name] = {
            editable: row.editable,
            cooldown_until: row.cooldown_until,
            admin_locked_forever: row.admin_locked_forever,
            admin_locked_until: row.admin_locked_until,
            admin_note: row.admin_note,
          }
        }
        setFieldLocks(map)
      })
  }, [user, supabase])

  function lockMessage(field: string): string | null {
    const lock = fieldLocks[field]
    if (!lock || lock.editable) return null
    if (lock.admin_locked_forever) {
      return lock.admin_note || "This field has been locked by an admin."
    }
    const until = lock.admin_locked_until || lock.cooldown_until
    if (until) {
      const date = new Date(until).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })
      return `You can change this again on ${date}.`
    }
    return "This field can't be changed right now."
  }

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login")
    }
  }, [loading, user, router])

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        username: user.username || "",
        phone: user.phone || "",
        whatsapp: user.whatsapp || "",
        location: user.location || "",
        bio: user.bio || "",
        avatar_url: user.avatar_url || "",
      })
    }
  }, [user])

  const getInitials = (name: string) => {
    if (!name) return "U"
    const parts = name.trim().split(" ")
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) || "" }))
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setAvatarPreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const errors: Record<string, string> = {}
    for (const field of ["name", "username", "phone", "whatsapp", "location", "bio"]) {
      const err = validateField(field, (formData as any)[field])
      if (err) errors[field] = err
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setError("Fix the highlighted fields before saving.")
      return
    }

    setIsSaving(true)
    setError("")
    setSuccess(false)

    let avatarUrl = formData.avatar_url

    if (avatarFile) {
      try {
        avatarUrl = await uploadAvatar(avatarFile)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to upload avatar. Please try again.")
        setIsSaving(false)
        return
      }
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        name: formData.name,
        username: formData.username || null,
        phone: formData.phone ? normalizeKenyanPhone(formData.phone) : null,
        whatsapp: formData.whatsapp ? normalizeKenyanPhone(formData.whatsapp) : null,
        location: formData.location || null,
        bio: formData.bio || null,
        avatar_url: avatarUrl || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)

    if (updateError) {
      const lockMessages: Record<string, string> = {
        phone_locked: "Your phone number was changed recently and can't be updated yet.",
        whatsapp_locked: "Your WhatsApp number was changed recently and can't be updated yet.",
      }
      let message = lockMessages[updateError.message]
      if (!message) {
        if (updateError.message.includes("phone_number_already_in_use") || updateError.message.includes("profiles_phone_unique")) {
          message = "That phone number is already registered to another account."
        } else if (updateError.message.includes("whatsapp_number_already_in_use") || updateError.message.includes("profiles_whatsapp_unique")) {
          message = "That WhatsApp number is already registered to another account."
        } else if (updateError.code === "23505") {
          message = "That username is already taken."
        }
      }
      setError(message || "Failed to update profile. Please try again.")
      setIsSaving(false)
      return
    }

    setAvatarFile(null)
    setAvatarPreview(null)
    await refreshProfile()
    setSuccess(true)
    setIsSaving(false)
    setTimeout(() => setSuccess(false), 3000)
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="container max-w-2xl py-10 px-6">
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-2 -ml-2 mb-4">
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>
      <h1 className="text-3xl font-bold tracking-tight mb-6">Edit Profile</h1>

      {success && (
        <Alert className="mb-4 bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800">
          <Check className="h-4 w-4" />
          <AlertDescription>Profile updated successfully!</AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Manage your public profile information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center space-y-4 sm:flex-row sm:space-y-0 sm:space-x-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={avatarPreview || formData.avatar_url} alt={formData.name} />
                <AvatarFallback>
                  {formData.name ? getInitials(formData.name) : <UserIcon className="h-8 w-8" />}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col space-y-2">
                <Label
                  htmlFor="avatar-upload"
                  className="cursor-pointer inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Change Photo
                </Label>
                <Input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={handleAvatarChange}
                />
                <p className="text-xs text-muted-foreground">JPG, PNG or GIF.</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                aria-invalid={!!fieldErrors.name}
                required
              />
              {fieldErrors.name && <p className="text-xs text-destructive">{fieldErrors.name}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                aria-invalid={!!fieldErrors.username}
              />
              {fieldErrors.username && <p className="text-xs text-destructive">{fieldErrors.username}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="flex items-center gap-2">
                <Input id="email" value={user.email || ""} disabled className="flex-1" />
                <ChangeEmailDialog
                  requestCodeUrl="/api/profile/email/request-code"
                  verifyCodeUrl="/api/profile/email/verify-code"
                  onEmailChanged={() => refreshProfile()}
                  disabled={fieldLocks.email && !fieldLocks.email.editable}
                />
              </div>
              {lockMessage("email") ? (
                <p className="text-xs text-muted-foreground">{lockMessage("email")}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Changing your email requires verifying the new address.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  aria-invalid={!!fieldErrors.phone}
                  disabled={fieldLocks.phone && !fieldLocks.phone.editable}
                />
                {fieldErrors.phone ? (
                  <p className="text-xs text-destructive">{fieldErrors.phone}</p>
                ) : lockMessage("phone") ? (
                  <p className="text-xs text-muted-foreground">{lockMessage("phone")}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">e.g. 0712345678</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp Number</Label>
                <Input
                  id="whatsapp"
                  name="whatsapp"
                  value={formData.whatsapp}
                  onChange={handleChange}
                  aria-invalid={!!fieldErrors.whatsapp}
                  disabled={fieldLocks.whatsapp && !fieldLocks.whatsapp.editable}
                />
                {fieldErrors.whatsapp ? (
                  <p className="text-xs text-destructive">{fieldErrors.whatsapp}</p>
                ) : lockMessage("whatsapp") ? (
                  <p className="text-xs text-muted-foreground">{lockMessage("whatsapp")}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">e.g. 0712345678</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                maxLength={100}
                aria-invalid={!!fieldErrors.location}
              />
              {fieldErrors.location && <p className="text-xs text-destructive">{fieldErrors.location}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                name="bio"
                rows={4}
                value={formData.bio}
                onChange={handleChange}
                maxLength={500}
                aria-invalid={!!fieldErrors.bio}
              />
              {fieldErrors.bio && <p className="text-xs text-destructive">{fieldErrors.bio}</p>}
            </div>
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button type="submit" disabled={isSaving || Object.values(fieldErrors).some(Boolean)}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
            <Link href="/settings">
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
