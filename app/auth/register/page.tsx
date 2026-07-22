"use client"

import type React from "react"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useAuth } from "@/lib/auth/auth-context"

function validateField(name: string, value: string): string | null {
  switch (name) {
    case "name":
      if (!value.trim()) return "Full name is required"
      if (value.trim().length < 2) return "Name is too short"
      if (value.length > 100) return "Name is too long"
      return null
    case "email":
      if (!value.trim()) return "Email is required"
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address"
      return null
    case "password":
      if (value.length < 8) return "At least 8 characters"
      return null
    default:
      return null
  }
}

export default function RegisterPage() {
  const { register, loading, user } = useAuth()
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isSendingCode, setIsSendingCode] = useState(false)
  const [otpNotice, setOtpNotice] = useState("")
  const [otpError, setOtpError] = useState("")
  const [otpCode, setOtpCode] = useState("")
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [redirected, setRedirected] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [isLockedOut, setIsLockedOut] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const id = setInterval(() => {
      setCooldown((s) => {
        if (s <= 1) {
          setIsLockedOut(false)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [cooldown])

  function formatCooldown(seconds: number) {
    if (seconds >= 60) {
      const m = Math.floor(seconds / 60)
      const s = seconds % 60
      return s > 0 ? `${m}m ${s}s` : `${m}m`
    }
    return `${seconds}s`
  }

  // If already logged in, redirect home - but only once
  useEffect(() => {
    if (!loading && user && !redirected && !isSuccess) {
      setRedirected(true)
      window.location.href = "/"
    }
  }, [user, loading, redirected, isSuccess])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) || "" }))
  }

  const handleSendCode = async () => {
    setIsSendingCode(true)
    setOtpError("")
    try {
      const res = await fetch("/api/profile/verification/email/request", { method: "POST" })
      const body = await res.json().catch(() => null)
      if (!res.ok) {
        if (typeof body?.lockedOutSeconds === "number") {
          setIsLockedOut(true)
          setCooldown(body.lockedOutSeconds)
        } else if (typeof body?.waitSeconds === "number") {
          setCooldown(body.waitSeconds)
        }
        throw new Error(body?.error || "Failed to send verification code")
      }
      setOtpNotice(`Code sent to ${body.email}.`)
      setCooldown(60)
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Failed to send verification code")
    } finally {
      setIsSendingCode(false)
    }
  }

  const handleVerifyEmailCode = async () => {
    setIsVerifyingOtp(true)
    setOtpError("")
    try {
      const res = await fetch("/api/profile/verification/email/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: otpCode }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || "Failed to verify code")
      window.location.href = "/"
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Failed to verify code")
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    const errors: Record<string, string> = {}
    for (const field of ["name", "email", "password"]) {
      const err = validateField(field, (formData as any)[field])
      if (err) errors[field] = err
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setError("Fix the highlighted fields before continuing.")
      setIsLoading(false)
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      setIsLoading(false)
      return
    }

    if (!terms) {
      setError("You must agree to the terms and conditions.")
      setIsLoading(false)
      return
    }

    try {
      const result = await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      })

      if (result.success) {
        if (result.requiresVerification) {
          setIsSuccess(true)
          await handleSendCode()
        } else {
          window.location.href = "/"
        }
      } else {
        setError(result.message || "Registration failed. Please try again.")
      }
    } catch (err) {
      setError("Registration failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (user && !isSuccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-sm text-muted-foreground">Redirecting...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 dark:bg-gray-900">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <Link href="/" className="text-2xl font-bold">
              MSU Joint
            </Link>
          </div>
          <CardTitle className="text-2xl font-bold text-center">Create an account</CardTitle>
          <CardDescription className="text-center">Enter your details to create a new buyer account</CardDescription>
        </CardHeader>

        {isSuccess ? (
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {isSendingCode
                ? "Sending a verification code to your email..."
                : otpNotice || "Enter the verification code we sent to your email."}
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="sm:w-40"
              />
              <Button
                type="button"
                onClick={handleVerifyEmailCode}
                disabled={isVerifyingOtp || isSendingCode || otpCode.length !== 6}
              >
                {isVerifyingOtp ? "Verifying..." : "Verify"}
              </Button>
            </div>
            {otpError && <p className="text-xs text-destructive">{otpError}</p>}
            <div className="text-center text-sm">
              {cooldown > 0 ? (
                <span className="text-muted-foreground">
                  {isLockedOut ? "Locked out. " : "Resend available in "}
                  {formatCooldown(cooldown)}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleSendCode}
                  disabled={isSendingCode}
                  className="text-primary hover:underline disabled:opacity-50"
                >
                  Resend code
                </button>
              )}
            </div>
            <div className="text-center">
              <Link href="/auth/login" className="text-primary hover:underline">
                Go to login
              </Link>
            </div>
          </CardContent>
        ) : (
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={handleChange}
                  aria-invalid={!!fieldErrors.name}
                  required
                />
                {fieldErrors.name && <p className="text-xs text-destructive">{fieldErrors.name}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  aria-invalid={!!fieldErrors.email}
                  required
                />
                {fieldErrors.email && <p className="text-xs text-destructive">{fieldErrors.email}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  aria-invalid={!!fieldErrors.password}
                  required
                />
                {fieldErrors.password && <p className="text-xs text-destructive">{fieldErrors.password}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="flex flex-row items-start space-x-3">
                <Checkbox id="terms" checked={terms} onCheckedChange={(v) => setTerms(!!v)} />
                <Label htmlFor="terms" className="text-sm font-normal leading-snug">
                  I agree to the{" "}
                  <Link href="/terms" className="text-primary hover:underline">
                    terms and conditions
                  </Link>
                </Label>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Creating account..." : "Register"}
              </Button>
              <div className="text-center text-sm">
                Already have an account?{" "}
                <Link href="/auth/login" className="text-primary hover:underline">
                  Login
                </Link>
              </div>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  )
}
