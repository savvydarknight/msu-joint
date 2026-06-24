"use client"
import Link from "next/link"
import { DialogTrigger } from "@/components/ui/dialog"

import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

import Image from "next/image"
import { notFound } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { MapPin, Calendar, Share2, Flag, Phone, MessageCircle } from "lucide-react"
import { getProductById, getRelatedProducts } from "@/data"
import ProductImageGallery from "@/components/product-image-gallery"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { formatRelativeTime } from "@/utils/date-utils"
import { useState } from "react"
import { toast } from "@/components/ui/use-toast"

// Import the utility function
import { getIdFromSlug } from "@/utils/url-utils"
import { slugify } from "@/lib/utils"

interface ProductPageProps {
  params: {
    id: string
  }
}

export default function ProductPage({ params }: ProductPageProps) {
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false)
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false)
  const [reportReason, setReportReason] = useState("prohibited")
  const [otherReasonText, setOtherReasonText] = useState("")

  // Update the product retrieval logic to extract the ID from the slug
  const product = getProductById(getIdFromSlug(params.id))

  if (!product) {
    notFound()
  }

  const relatedProducts = getRelatedProducts(product.category, product.id)

  // Format WhatsApp message with product details
  const formatWhatsAppMessage = () => {
    const message = `Hi, I'm interested in your product "${product.title}" for ${product.price} on MSU Joint. Is it still available?
    Product link > ${window.location.href}`
    return encodeURIComponent(message)
  }

  // Fix the getSellerName function to ensure it never returns "Unknown Seller"
  const getSellerName = (seller: any): string => {
    if (typeof seller === "string") return seller
    if (seller && typeof seller === "object" && "name" in seller) return seller.name
    if (seller && typeof seller === "object" && "sellerId" in seller) return `Seller ${seller.sellerId}`
    return "Seller" // Fallback to just "Seller" instead of "Unknown Seller"
  }

  // Helper function to safely get seller phone
  const getSellerPhone = (seller: any): string | null => {
    if (seller && typeof seller === "object" && "phone" in seller) return seller.phone
    return "+254712345678" // Default phone number if none is provided
  }

  // Get seller information
  const sellerName = getSellerName(product.seller)
  const sellerPhone = getSellerPhone(product.seller)

  // Format the date as relative time
  const formattedDate = formatRelativeTime(product.postedAt)

  // Share functionality
  const handleShare = async () => {
    const shareData = {
      title: product.title,
      text: `Check out this ${product.title} for ${product.price} on MSU Joint!`,
      url: window.location.href,
    }

    try {
      if (navigator.share) {
        await navigator.share(shareData)
        toast({
          title: "Shared successfully",
          description: "Product has been shared",
        })
      } else {
        // Fallback for browsers that don't support the Web Share API
        setIsShareDialogOpen(true)
      }
    } catch (error) {
      console.error("Error sharing:", error)
      setIsShareDialogOpen(true)
    }
  }

  // Copy to clipboard function
  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href)
    toast({
      title: "Link copied",
      description: "Product link has been copied to clipboard",
    })
    setIsShareDialogOpen(false)
  }

  // Report functionality
  const handleReport = () => {
    setIsReportDialogOpen(true)
  }

  const handleReportSubmit = () => {
    // In a real app, this would send the report to a backend
    const reasonText = reportReason === "other" ? otherReasonText : reportReason
    console.log(`Reporting product ${product.id} for reason: ${reasonText}`)

    toast({
      title: "Report submitted",
      description: "Thank you for your feedback. We'll review this product.",
    })

    // Reset form and close dialog
    setReportReason("prohibited")
    setOtherReasonText("")
    setIsReportDialogOpen(false)
  }

  return (
    <div className="container py-8 md:py-12">
      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        {/* Product Images */}
        <div>
          <ProductImageGallery images={product.images || [product.image]} title={product.title} />
        </div>

        {/* Product Details */}
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <Link href={`/products/category/${product.category.toLowerCase().replace(/\s+/g, "-")}`}>
              <Badge variant="outline" className="hover:bg-secondary transition-colors">
                {product.category}
              </Badge>
            </Link>
            <div className="flex gap-2">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleShare}>
                <Share2 className="h-4 w-4" />
                <span className="sr-only">Share</span>
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleReport}>
                <Flag className="h-4 w-4" />
                <span className="sr-only">Report</span>
              </Button>
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-bold md:text-3xl">{product.title}</h1>
            <p className="mt-2 text-3xl font-bold text-primary">{product.price}</p>
          </div>

          <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              <span>{product.location}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>Posted {formattedDate}</span>
            </div>
          </div>

          {product.condition && (
            <Badge variant="outline" className="w-fit">
              {product.condition}
            </Badge>
          )}

          <Separator />

          {/* Description */}
          <div className="flex flex-col gap-2">
            <h2 className="font-semibold">Description</h2>
            <p className="text-muted-foreground whitespace-pre-line">
              {product.description || "No description provided for this product."}
            </p>
          </div>

          <Separator />

          {/* Seller Info */}
          <div className="flex flex-col gap-4">
            <h2 className="font-semibold">Seller Information</h2>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-lg font-semibold">
                {sellerName.charAt(0)}
              </div>
              <div>
                <p className="font-medium">{sellerName}</p>
                {typeof product.seller === "object" && product.seller && "joinedAt" in product.seller ? (
                  <p className="text-sm text-muted-foreground">
                    Member since{" "}
                    {new Date(product.seller.joinedAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">Member since Aug 2023</p>
                )}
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
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-6">Similar Products</h2>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {relatedProducts.map((relatedProduct) => (
              <Link key={relatedProduct.id} href={`/products/${slugify(relatedProduct.title)}-${relatedProduct.id}`}>
                <Card className="h-full overflow-hidden product-card">
                  <div className="aspect-square relative overflow-hidden">
                    <Image
                      src={relatedProduct.image || "/placeholder.svg"}
                      alt={relatedProduct.title}
                      fill
                      className="object-cover product-image"
                    />
                  </div>
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-semibold line-clamp-1">{relatedProduct.title}</h3>
                      <p className="text-lg font-bold text-primary">{relatedProduct.price}</p>
                      <p className="text-sm text-muted-foreground">Seller: {getSellerName(relatedProduct.seller)}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Share Dialog */}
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
                className="flex items-center gap-2"
                onClick={() => {
                  window.open(
                    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`,
                    "_blank",
                  )
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5 text-[#1877F2]"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                </svg>
                Facebook
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => {
                  window.open(
                    `https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out this ${product.title} for ${product.price} on MSU Joint!`)}&url=${encodeURIComponent(window.location.href)}`,
                    "_blank",
                  )
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5 text-[#1DA1F2]"
                >
                  <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
                </svg>
                Twitter
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => {
                  window.open(
                    `https://wa.me/?text=${encodeURIComponent(`Check out this ${product.title} for ${product.price} on MSU Joint! ${window.location.href}`)}`,
                    "_blank",
                  )
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5 text-[#25D366]"
                >
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                </svg>
                WhatsApp
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Dialog */}
      <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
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

            {reportReason === "other" && (
              <div className="space-y-2">
                <Label htmlFor="otherReason">Please specify:</Label>
                <Textarea
                  id="otherReason"
                  placeholder="Please provide details about your report"
                  value={otherReasonText}
                  onChange={(e) => setOtherReasonText(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>
            )}

            <Button
              className="w-full mt-2"
              onClick={handleReportSubmit}
              disabled={reportReason === "other" && !otherReasonText.trim()}
            >
              Submit Report
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

