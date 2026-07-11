"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { AlertCircle, Check, Loader2, Upload, User as UserIcon, Sun, Moon, Laptop } from "lucide-react"
import { useAuth } from "@/lib/auth/auth-context"
import { createClient } from "@/lib/supabase/client"
import { uploadAvatar } from "@/lib/supabase/avatar"
import { ChangeEmailDialog } from "@/components/change-email-dialog"

export default function SettingsPage() {
  const router = useRouter()
  const { user, loading, refreshProfile } = useAuth()
  const { theme, setTheme } = useTheme()
  const supabase = createClient()

  const [isSaving, setIsSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  const [securitySuccess, setSecuritySuccess] = useState(false)
  const [securityError, setSecurityError] = useState("")
  const [securityData, setSecurityData] = useState({ newPassword: "", confirmPassword: "" })

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    phone: "",
    whatsapp: "",
    location: "",
    bio: "",
    avatar_url: "",
  })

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
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setAvatarPreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleAvatarClick = () => fileInputRef.current?.click()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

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
        phone: formData.phone || null,
        whatsapp: formData.whatsapp || null,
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
      setError(
        lockMessages[updateError.message] ||
          (updateError.code === "23505"
            ? "That username is already taken."
            : "Failed to update profile. Please try again.")
      )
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

  const handleSecuritySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSecurityError("")
    setSecuritySuccess(false)

    if (securityData.newPassword !== securityData.confirmPassword) {
      setSecurityError("New passwords do not match")
      return
    }
    if (securityData.newPassword.length < 6) {
      setSecurityError("New password must be at least 6 characters")
      return
    }

    setIsUpdatingPassword(true)
    const { error: pwError } = await supabase.auth.updateUser({ password: securityData.newPassword })

    if (pwError) {
      setSecurityError(pwError.message)
      setIsUpdatingPassword(false)
      return
    }

    setSecuritySuccess(true)
    setSecurityData({ newPassword: "", confirmPassword: "" })
    setIsUpdatingPassword(false)
    setTimeout(() => setSecuritySuccess(false), 3000)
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
      <h1 className="text-3xl font-bold tracking-tight mb-6">Settings</h1>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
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
                  <Avatar className="h-20 w-20 cursor-pointer" onClick={handleAvatarClick}>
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
                  <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input id="username" name="username" value={formData.username} onChange={handleChange} />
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
                      disabled={fieldLocks.phone && !fieldLocks.phone.editable}
                    />
                    {lockMessage("phone") && (
                      <p className="text-xs text-muted-foreground">{lockMessage("phone")}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="whatsapp">WhatsApp Number</Label>
                    <Input
                      id="whatsapp"
                      name="whatsapp"
                      value={formData.whatsapp}
                      onChange={handleChange}
                      disabled={fieldLocks.whatsapp && !fieldLocks.whatsapp.editable}
                    />
                    {lockMessage("whatsapp") && (
                      <p className="text-xs text-muted-foreground">{lockMessage("whatsapp")}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" name="location" value={formData.location} onChange={handleChange} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea id="bio" name="bio" rows={4} value={formData.bio} onChange={handleChange} />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="security">
          <form onSubmit={handleSecuritySubmit}>
            <Card>
              <CardHeader>
                <CardTitle>Security</CardTitle>
                <CardDescription>Manage your account password</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {securitySuccess && (
                  <Alert className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800">
                    <Check className="h-4 w-4" />
                    <AlertDescription>Password updated successfully!</AlertDescription>
                  </Alert>
                )}
                {securityError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{securityError}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={securityData.newPassword}
                    onChange={(e) => setSecurityData((prev) => ({ ...prev, newPassword: e.target.value }))}
                    required
                  />
                  <p className="text-xs text-muted-foreground">Password must be at least 6 characters</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={securityData.confirmPassword}
                    onChange={(e) => setSecurityData((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                    required
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isUpdatingPassword}>
                  {isUpdatingPassword ? "Updating..." : "Change Password"}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize how MSU Joint looks for you</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label>Theme</Label>
                <RadioGroup
                  defaultValue={theme || "light"}
                  onValueChange={setTheme}
                  className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3"
                >
                  <div>
                    <RadioGroupItem value="light" id="theme-light" className="peer sr-only" />
                    <Label
                      htmlFor="theme-light"
                      className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                    >
                      <Sun className="mb-3 h-6 w-6" />
                      <span className="text-center">Light</span>
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="dark" id="theme-dark" className="peer sr-only" />
                    <Label
                      htmlFor="theme-dark"
                      className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                    >
                      <Moon className="mb-3 h-6 w-6" />
                      <span className="text-center">Dark</span>
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="system" id="theme-system" className="peer sr-only" />
                    <Label
                      htmlFor="theme-system"
                      className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                    >
                      <Laptop className="mb-3 h-6 w-6" />
                      <span className="text-center">System</span>
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}