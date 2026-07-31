"use client"
import Link from "next/link"
import { DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import Image from "next/image"
import { notFound, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { MapPin, Calendar, Share2, Flag, Phone, MessageCircle, MessageSquare, Loader2 } from "lucide-react"
import ProductImageGallery from "@/components/product-image-gallery"
import { ProductDetailSkeleton } from "@/components/product-detail-skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { toast } from "@/components/ui/use-toast"
import { toViewProduct, type ViewProduct } from "@/lib/view-model"
import type { ProductRow } from "@/lib/db/types"
import { useAuth } from "@/lib/auth/auth-context"
import { getOrCreateConversation, getBlockedUserIds } from "@/lib/chat/api"

export default function ProductPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { user } = useAuth()
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false)
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false)
  const [reportReason, setReportReason] = useState("prohibited")
  const [reportNote, setReportNote] = useState("")
  const [isSubmittingReport, setIsSubmittingReport] = useState(false)
  const [isStartingChat, setIsStartingChat] = useState(false)

  const [product, setProduct] = useState<ViewProduct | null>(null)
  const [relatedProducts, setRelatedProducts] = useState<ViewProduct[]>([])
  const [moreFromSeller, setMoreFromSeller] = useState<ViewProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let active = true
    fetch(`/api/products/${params.id}`)
      .then(async (res) => {
        if (!res.ok) {
          if (active) setMissing(true)
          return
        }
        const row: ProductRow = await res.json()
        if (!active) return
        const vp = toViewProduct(row)
        setProduct(vp)
        setLoading(false)

        fetch(`/api/products/${params.id}/related?category=${row.category}&sellerId=${row.seller_id}&limit=8`)
          .then((r) => r.json())
          .then((rows: ProductRow[]) => {
            if (active) setRelatedProducts(rows.map((r) => toViewProduct(r)))
          })

        fetch(`/api/products/${params.id}/more-from-seller?sellerId=${row.seller_id}&limit=8`)
          .then((r) => r.json())
          .then((rows: ProductRow[]) => {
            if (active) setMoreFromSeller(rows.map((r) => toViewProduct(r)))
          })
      })
      .catch(() => active && setMissing(true))
    return () => {
      active = false
    }
  }, [params.id])

  if (missing) notFound()
  if (loading || !product) {
    return <ProductDetailSkeleton />
  }

  const sellerName = product.seller.name
  const sellerPhone = product.seller.whatsapp || product.seller.phone || ""

  const formatWhatsAppMessage = () => {
    const message = `Hi, I'm interested in your product "${product.title}" for ${product.price} on MSU Joint. Is it still available?
    Product link > ${window.location.href}`
    return encodeURIComponent(message)
  }

  const handleShare = async () => {
    const shareData = { title: product.title, text: `Check out this ${product.title} for ${product.price} on MSU Joint!`, url: window.location.href }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
        toast({ title: "Shared successfully", description: "Product has been shared" })
      } else {
        setIsShareDialogOpen(true)
      }
    } catch {
      setIsShareDialogOpen(true)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href)
    toast({ title: "Link copied", description: "Product link has been copied to clipboard" })
    setIsShareDialogOpen(false)
  }

  const handleStartChat = async () => {
    if (!user) {
      router.push(`/login?redirect=/products/${params.id}`)
      return
    }
    if (user.id === product.seller.id) {
      toast({ title: "This is your listing", description: "You can't message yourself about your own product." })
      return
    }

    const withTimeout = <T,>(promise: Promise<T>, label: string) =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`Timed out: ${label}`)), 8000)),
      ])

    setIsStartingChat(true)
    try {
      const blockedIds = await withTimeout(getBlockedUserIds(user.id), "checking blocked users")
      if (blockedIds.has(product.seller.id)) {
        toast({ title: "Can't start chat", description: "You've blocked this seller." })
        return
      }

      const { data: conversation, error } = await withTimeout(
        getOrCreateConversation(params.id, user.id, product.seller.id),
        "creating conversation"
      )
      if (error || !conversation) {
        toast({
          title: "Couldn't start chat",
          description: error?.message || "Please try again in a moment.",
          variant: "destructive",
        })
        return
      }

      router.push(`/chat/${conversation.id}?share_product=${product.id}`)
    } catch (err) {
      toast({
        title: "Couldn't start chat",
        description: err instanceof Error ? err.message : "Something went wrong. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsStartingChat(false)
    }
  }

  const REPORT_REASON_LABELS: Record<string, string> = {
    prohibited: "Prohibited item",
    fraudulent: "Fraudulent listing",
    duplicate: "Duplicate listing",
    incorrect: "Incorrect information",
    other: "Other",
  }

  const handleReportSubmit = async () => {
    setIsSubmittingReport(true)
    try {
      const res = await fetch(`/api/products/${product.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: REPORT_REASON_LABELS[reportReason] || reportReason, note: reportNote }),
      })
      if (!res.ok) throw new Error()
      toast({ title: "Report submitted", description: "Thank you for your feedback. We'll review this product." })
      setReportReason("prohibited")
      setReportNote("")
      setIsReportDialogOpen(false)
    } catch {
      toast({
        title: "Couldn't submit report",
        description: "Please try again in a moment.",
        variant: "destructive",
      })
    } finally {
      setIsSubmittingReport(false)
    }
  }

  return (
    <div className="container py-8 md:py-12">
      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <div>
          <ProductImageGallery images={product.images} title={product.title} />
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold md:text-3xl">{product.title}</h1>
            <div className="flex gap-2 shrink-0">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleShare}>
                <Share2 className="h-4 w-4" />
                <span className="sr-only">Share</span>
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsReportDialogOpen(true)}>
                <Flag className="h-4 w-4" />
                <span className="sr-only">Report</span>
              </Button>
            </div>
          </div>

          <p className="-mt-2 text-3xl font-bold text-primary">{product.price}</p>

          <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              <span>{product.location}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>Posted {product.date}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href={`/products/category/${product.category}`}>
              <Badge variant="outline" className="hover:bg-secondary transition-colors">
                {product.categoryName}
              </Badge>
            </Link>
            {product.subcategory && <Badge variant="outline">{product.subcategory}</Badge>}
            {product.condition && <Badge variant="outline">{product.condition}</Badge>}
            {product.categoryFields.map((f) => (
              <Badge key={f.key} variant="outline">
                {f.label}: {f.value}
              </Badge>
            ))}
          </div>

          <Separator />

          <div className="flex flex-col gap-2">
            <h2 className="font-semibold">Description</h2>
            <p className="text-muted-foreground whitespace-pre-line">
              {product.description || "No description provided for this product."}
            </p>
          </div>

          <Separator />

          <div className="flex flex-col gap-4">
            <h2 className="font-semibold">Seller Information</h2>
            <div className="flex items-center gap-3">
              <div className="relative h-12 w-12 rounded-full bg-muted flex items-center justify-center text-lg font-semibold overflow-hidden shrink-0">
                {product.seller.avatar_url ? (
                  <Image src={product.seller.avatar_url} alt={sellerName} fill className="object-cover" />
                ) : (
                  sellerName.charAt(0)
                )}
              </div>
              <div>
                <p className="font-medium">{sellerName}</p>
                {product.seller.joinedAt ? (
                  <p className="text-sm text-muted-foreground">
                    Member since {product.seller.joinedAt.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </p>
                ) : null}
              </div>
            </div>

            <Dialog>
              <DialogTrigger asChild>
                <Button className="w-full">Contact Seller</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Contact {sellerName}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-4 py-4">
                  <p className="text-center text-muted-foreground">Contact the seller about this product</p>
                  <Button className="w-full" onClick={handleStartChat} disabled={isStartingChat}>
                    {isStartingChat ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <MessageSquare className="mr-2 h-4 w-4" />
                    )}
                    Chat on MSU Joint
                  </Button>
                  {sellerPhone && (
                    <div className="flex gap-4">
                      <a href={`tel:${sellerPhone.replace(/\D/g, "")}`} className="flex-1">
                        <Button variant="outline" className="w-full">
                          <Phone className="mr-2 h-4 w-4" />
                          Call the seller
                        </Button>
                      </a>
                      <a
                        href={`https://wa.me/${sellerPhone.replace(/\D/g, "")}?text=${formatWhatsAppMessage()}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1"
                      >
                        <Button className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white">
                          <MessageCircle className="mr-2 h-4 w-4" />
                          WhatsApp the seller
                        </Button>
                      </a>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-6">Similar Products</h2>
          <div className="flex overflow-x-auto gap-4 pb-2 snap-x snap-mandatory scroll-px-4 -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {relatedProducts.slice(0, 8).map((relatedProduct) => (
              <Link
                key={relatedProduct.id}
                href={`/products/${relatedProduct.id}`}
                className="shrink-0 w-[42vw] sm:w-48 md:w-56 snap-start"
              >
                <Card className="h-full overflow-hidden product-card">
                  <div className="aspect-square relative overflow-hidden">
                    <Image src={relatedProduct.image} alt={relatedProduct.title} fill className="object-cover product-image" />
                  </div>
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-semibold line-clamp-1">{relatedProduct.title}</h3>
                      <p className="text-lg font-bold text-primary">{relatedProduct.price}</p>
                      <p className="text-sm text-muted-foreground">Seller: {relatedProduct.seller.name}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link href={`/products/category/${product.category}`}>
              <Button variant="outline">See all similar products</Button>
            </Link>
          </div>
        </div>
      )}

      {moreFromSeller.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-6">More from {sellerName}</h2>
          <div className="flex overflow-x-auto gap-4 pb-2 snap-x snap-mandatory scroll-px-4 -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {moreFromSeller.slice(0, 8).map((sellerProduct) => (
              <Link
                key={sellerProduct.id}
                href={`/products/${sellerProduct.id}`}
                className="shrink-0 w-[42vw] sm:w-48 md:w-56 snap-start"
              >
                <Card className="h-full overflow-hidden product-card">
                  <div className="aspect-square relative overflow-hidden">
                    <Image src={sellerProduct.image} alt={sellerProduct.title} fill className="object-cover product-image" />
                  </div>
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-semibold line-clamp-1">{sellerProduct.title}</h3>
                      <p className="text-lg font-bold text-primary">{sellerProduct.price}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Share this product</DialogTitle>
            <DialogDescription>Share this product with friends or on social media</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Product Link</p>
              <div className="flex items-center gap-2">
                <Input value={typeof window !== "undefined" ? window.location.href : ""} readOnly className="flex-1" />
                <Button onClick={copyToClipboard} className="shrink-0">
                  Copy
                </Button>
              </div>
            </div>
            <div className="flex justify-center gap-4 mt-2">
              <Button
                variant="outline"
                onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, "_blank")}
              >
                Facebook
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  window.open(
                    `https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out this ${product.title} for ${product.price} on MSU Joint!`)}&url=${encodeURIComponent(window.location.href)}`,
                    "_blank",
                  )
                }
              >
                Twitter
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  window.open(`https://wa.me/?text=${encodeURIComponent(`Check out this ${product.title} for ${product.price} on MSU Joint! ${window.location.href}`)}`, "_blank")
                }
              >
                WhatsApp
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isReportDialogOpen} onOpenChange={(open) => !isSubmittingReport && setIsReportDialogOpen(open)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report this product</DialogTitle>
            <DialogDescription>Let us know why you're reporting this product</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <RadioGroup defaultValue="prohibited" className="space-y-3" onValueChange={setReportReason}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="prohibited" id="prohibited" />
                <Label htmlFor="prohibited">Prohibited item</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="fraudulent" id="fraudulent" />
                <Label htmlFor="fraudulent">Fraudulent listing</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="duplicate" id="duplicate" />
                <Label htmlFor="duplicate">Duplicate listing</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="incorrect" id="incorrect" />
                <Label htmlFor="incorrect">Incorrect information</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="other" id="other" />
                <Label htmlFor="other">Other</Label>
              </div>
            </RadioGroup>
            <div className="space-y-2">
              <Label htmlFor="reportNote">
                Additional details {reportReason === "other" ? "" : "(optional)"}
              </Label>
              <Textarea
                id="reportNote"
                placeholder="Add any details that might help us review this report"
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                className="min-h-[80px]"
                maxLength={1000}
              />
            </div>
            <Button
              className="w-full mt-2"
              onClick={handleReportSubmit}
              disabled={isSubmittingReport || (reportReason === "other" && !reportNote.trim())}
            >
              {isSubmittingReport ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Report"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
