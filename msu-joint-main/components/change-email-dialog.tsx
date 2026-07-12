"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, Loader2 } from "lucide-react"

interface ChangeEmailDialogProps {
  requestCodeUrl: string
  verifyCodeUrl: string
  onEmailChanged: (newEmail: string) => void
  disabled?: boolean
}

export function ChangeEmailDialog({
  requestCodeUrl,
  verifyCodeUrl,
  onEmailChanged,
  disabled,
}: ChangeEmailDialogProps) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<"email" | "code">("email")
  const [newEmail, setNewEmail] = useState("")
  const [code, setCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  function reset() {
    setStep("email")
    setNewEmail("")
    setCode("")
    setError("")
  }

  async function handleRequestCode() {
    setError("")
    setIsLoading(true)
    try {
      const res = await fetch(requestCodeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_email: newEmail }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || "Failed to send code")
      setStep("code")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send code")
    } finally {
      setIsLoading(false)
    }
  }

  async function handleVerifyCode() {
    setError("")
    setIsLoading(true)
    try {
      const res = await fetch(verifyCodeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || "Invalid code")
      onEmailChanged(body.email)
      setOpen(false)
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid code")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={disabled}>
          Change Email
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{step === "email" ? "Change your email" : "Enter verification code"}</DialogTitle>
          <DialogDescription>
            {step === "email"
              ? "We'll send a 6-digit code to your new email address to confirm it's yours."
              : `Enter the code we sent to ${newEmail}.`}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {step === "email" ? (
          <div className="space-y-2">
            <Label htmlFor="new-email">New email address</Label>
            <Input
              id="new-email"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="verification-code">Verification code</Label>
            <Input
              id="verification-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
            />
          </div>
        )}

        <DialogFooter>
          {step === "code" && (
            <Button type="button" variant="ghost" onClick={() => setStep("email")} disabled={isLoading}>
              Back
            </Button>
          )}
          <Button
            type="button"
            onClick={step === "email" ? handleRequestCode : handleVerifyCode}
            disabled={isLoading || (step === "email" ? !newEmail : code.length !== 6)}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {step === "email" ? "Send Code" : "Verify & Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
