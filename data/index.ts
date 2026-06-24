import { type Seller, getSellerById } from "./sellers"
import { formatRelativeTime } from "@/utils/date-utils"

// Product Types
export interface Product {
  id: string | number
  title: string
  price: string
  description?: string
  image: string
  images?: string[]
  seller: string | Seller | { sellerId: string }
  category: string
  condition?: string
  location: string
  date: string
  postedAt: Date // Actual date when posted
  views?: number
}

// Categories
export const categories = [
  { name: "All Categories", icon: null, slug: "all" },
  { name: "Electronics", icon: "Laptop", slug: "electronics" },
  { name: "Phones", icon: "Smartphone", slug: "phones" },
  { name: "Books", icon: "BookOpen", slug: "books" },
  { name: "Accommodation", icon: "Home", slug: "accommodation" },
  { name: "Clothing", icon: "ShoppingBag", slug: "clothing" },
  { name: "Food", icon: "Utensils", slug: "food" },
]

// Locations
export const locations = [
  { value: "all", label: "All Locations" },
  { value: "college-campus", label: "College Campus" },
  { value: "niles", label: "Niles" },
  { value: "sunrise", label: "Sunrise" },
  { value: "nyawita", label: "Nyawita" },
  { value: "market", label: "Market" },
  { value: "green-valley", label: "Green Valley" },
  { value: "ram", label: "RAM" },
  { value: "coptic", label: "Coptic" },
  { value: "lela", label: "Lela" },
  { value: "mabungo", label: "Mabungo" },
  { value: "luanda", label: "Luanda" },
  { value: "ebusakami", label: "Ebusakami" },
  { value: "chulaimbo", label: "Chulaimbo" },
  { value: "siriba-campus", label: "Siriba Campus" },
  { value: "mbwa-kali", label: "Mbwa Kali" },
  { value: "daraja-mbili", label: "Daraja mbili" },
]

// Products with actual dates
export const products: Product[] = [
  {
    id: "1",
    title: "HP Laptop - Almost New",
    price: "KSh 35,000",
    description:
      "HP Pavilion laptop, 8GB RAM, 512GB SSD, Intel Core i5 processor. Only used for 3 months. Comes with original charger and box. Perfect for students and professionals alike. Battery life is excellent, lasting up to 6 hours on a single charge. No scratches or dents.",
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYRomgAcc7JT_4LDR-RegNdcHT1Ooz8gj0AIgufoXClz6wYbLSSusiJoIuW35HYpNBT_Y&usqp=CAU",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQxLVWrrgkFw_cTbWhcaM54M_O3bLJ1ZXJIOA&s",
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYRomgAcc7JT_4LDR-RegNdcHT1Ooz8gj0AIgufoXClz6wYbLSSusiJoIuW35HYpNBT_Y&usqp=CAU",
      "https://www.hp.com/gb-en/shop/Html/Merch/Images/c08914978_1750x1285.jpg",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "1" },
    category: "Electronics",
    condition: "Like New",
    location: "College Campus",
    postedAt: new Date("2025-04-03T09:30:00"),
    views: 45,
  },
  {
    id: "2",
    title: "iPhone 12 - Good Condition",
    price: "KSh 45,000",
    description:
      "iPhone 12 with 128GB storage in blue color. Battery health at 89%. Comes with original charger and box. Minor scratches on the back but screen is in perfect condition. Face ID works perfectly. iOS updated to the latest version.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpiqSGJymCG_aEbGpO-LNfhDZ-oo22etBa2A&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTmTpWJQhUnK4XhE-1uoy-R5yrvYodIYwCLvQ&s",
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpiqSGJymCG_aEbGpO-LNfhDZ-oo22etBa2A&s",
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT1Wn95QG8X-7XmbWeEj4z1YnUYB2Q_-fup7g&s",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "2" },
    category: "Phones",
    condition: "Good",
    location: "Nyawita",
    postedAt: new Date("2025-03-18T14:45:00"),
    views: 67,
  },
  {
    id: "3",
    title: "Engineering Textbooks Bundle",
    price: "KSh 3,500",
    description:
      "Bundle of engineering textbooks including Calculus, Physics, Mechanics, and Electrical Engineering. All books are in good condition with minimal highlighting. Perfect for first and second-year engineering students. Save over 50% compared to buying new.",
    image: "/placeholder.svg?height=300&width=400",
    images: [
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "3" },
    category: "Books",
    condition: "Good",
    location: "Siriba Campus",
    postedAt: new Date("2025-03-20T11:15:00"),
    views: 32,
  },
  {
    id: "4",
    title: "Room for Rent - Near Campus",
    price: "KSh 8,000/month",
    description:
      "Single room available for rent just 5 minutes walk from the main campus gate. Includes electricity and water. Shared bathroom and kitchen. Security is good with a caretaker on site. Available immediately. Minimum 3 months contract.",
    image: "/placeholder.svg?height=300&width=400",
    images: [
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "4" },
    category: "Accommodation",
    condition: "N/A",
    location: "Niles",
    postedAt: new Date("2025-03-22T16:30:00"),
    views: 89,
  },
  {
    id: "5",
    title: "Dell XPS 13 - Brand New",
    price: "KSh 85,000",
    description:
      "Brand new Dell XPS 13 laptop. 16GB RAM, 512GB SSD, Intel Core i7 processor. Still sealed in the box. Comes with 1-year warranty. Selling because I received it as a gift but already have a similar laptop.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToONUT9NbT0-7a9MwoPA8YFCJMbBscx4cQJQ&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTFb7bsJ_BCA_VQmpWaF5IfUpmX2o8Y3h5aEA&s",
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToONUT9NbT0-7a9MwoPA8YFCJMbBscx4cQJQ&s",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "5" },
    category: "Electronics",
    condition: "New",
    location: "Market",
    postedAt: new Date("2025-03-23T10:00:00"),
    views: 12,
  },
  {
    id: "6",
    title: "Samsung Galaxy S21 - Mint Condition",
    price: "KSh 40,000",
    description:
      "Samsung Galaxy S21 in phantom black. 256GB storage, 8GB RAM. Used for only 4 months. No scratches or dents. Battery health at 95%. Comes with original accessories and box. Selling because I'm upgrading to the S23.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ41QFhwwbhYV7C1NgFiuCazNYIOOY0k_eAlw&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ41QFhwwbhYV7C1NgFiuCazNYIOOY0k_eAlw&s",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "6" },
    category: "Phones",
    condition: "Like New",
    location: "Green Valley",
    postedAt: new Date("2025-03-24T13:20:00"),
    views: 54,
  },
  {
    id: "7",
    title: "Business Management Books",
    price: "KSh 2,800",
    description:
      "Collection of business management books including Marketing, Finance, Human Resources, and Strategic Management. Perfect for BBA students. All books are in excellent condition with no markings.",
    image: "/placeholder.svg?height=300&width=400",
    images: [
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "7" },
    category: "Books",
    condition: "Excellent",
    location: "RAM",
    postedAt: new Date("2025-03-25T15:45:00"),
    views: 28,
  },
  {
    id: "8",
    title: "Hostel Room Available",
    price: "KSh 20,000/semester",
    description:
      "Hostel room available in a quiet neighborhood. Includes WiFi, electricity, and water. Shared kitchen and bathroom. 10 minutes walk to campus. Security is excellent with CCTV cameras and a guard at night.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTVato1-kfao6k1Li9-w0L3Jrx-8vSCdXcXEQ&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTVato1-kfao6k1Li9-w0L3Jrx-8vSCdXcXEQ&s",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "8" },
    category: "Accommodation",
    condition: "N/A",
    location: "Coptic",
    postedAt: new Date("2025-03-26T18:10:00"),
    views: 76,
  },
  {
    id: "9",
    title: "MacBook Pro M1 - Sealed",
    price: "KSh 120,000",
    description:
      "Brand new MacBook Pro with M1 chip, 16GB RAM, 512GB SSD. Still sealed in original packaging with warranty.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSh5sslPifc7hmFQSBSsTXxlrpMHTSbFXOcWw&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSh5sslPifc7hmFQSBSsTXxlrpMHTSbFXOcWw&s",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "9" },
    category: "Electronics",
    condition: "New",
    location: "Lela",
    postedAt: new Date("2025-03-27T09:05:00"),
    views: 15,
  },
  {
    id: "10",
    title: "Google Pixel 6 - Like New",
    price: "KSh 35,000",
    description:
      "Google Pixel 6 in perfect condition, 128GB storage. Includes original charger and case. No scratches or dents.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS4GVeofUOSqlc3SFSgY-00lC31d2XW_ug8-w&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR2cvT9koYzkO-sHkNUIIeWpuLiY5_qZNA2Pg&s",
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS4GVeofUOSqlc3SFSgY-00lC31d2XW_ug8-w&s",
    ],
    seller: { sellerId: "10" },
    category: "Phones",
    condition: "Like New",
    location: "Mabungo",
    postedAt: new Date("2025-03-24T11:30:00"),
    views: 22,
  },
  {
    id: "11",
    title: "Psychology Textbooks Set",
    price: "KSh 4,200",
    description:
      "Complete set of psychology textbooks for undergraduate students. All in excellent condition with minimal highlighting.",
    image: "/placeholder.svg?height=300&width=400",
    images: ["/placeholder.svg?height=600&width=800", "/placeholder.svg?height=600&width=800"],
    seller: { sellerId: "7" },
    category: "Books",
    condition: "Excellent",
    location: "Luanda",
    postedAt: new Date("2025-03-20T14:15:00"),
    views: 18,
  },
  {
    id: "12",
    title: "Single Room - Furnished",
    price: "KSh 7,500/month",
    description:
      "Furnished single room available for rent. Includes bed, desk, and wardrobe. Shared bathroom and kitchen facilities.",
    image: "/placeholder.svg?height=300&width=400",
    images: ["/placeholder.svg?height=600&width=800", "/placeholder.svg?height=600&width=800"],
    seller: { sellerId: "4" },
    category: "Accommodation",
    condition: "N/A",
    location: "Ebusakami",
    postedAt: new Date("2025-03-22T17:25:00"),
    views: 34,
  },
  {
    id: "13",
    title: "Nike Sneakers - Size 42",
    price: "KSh 3,800",
    description:
      "Nike Air Max sneakers in black/white colorway. Worn only a few times, in excellent condition. Original box included.",
    image: "/placeholder.svg?height=300&width=400",
    images: ["/placeholder.svg?height=600&width=800", "/placeholder.svg?height=600&width=800"],
    seller: { sellerId: "3" },
    category: "Clothing",
    condition: "Good",
    location: "Chulaimbo",
    postedAt: new Date("2025-03-21T12:40:00"),
    views: 27,
  },
  {
    id: "14",
    title: "Home-Cooked Meals Subscription",
    price: "KSh 2,500/week",
    description:
      "Weekly subscription for home-cooked meals. Includes lunch and dinner, Monday through Friday. Various options available.",
    image: "/placeholder.svg?height=300&width=400",
    images: ["/placeholder.svg?height=600&width=800", "/placeholder.svg?height=600&width=800"],
    seller: { sellerId: "2" },
    category: "Food",
    condition: "N/A",
    location: "Sunrise",
    postedAt: new Date("2025-03-23T08:50:00"),
    views: 41,
  },
  {
    id: "15",
    title: "Gaming Laptop - MSI",
    price: "KSh 75,000",
    description:
      "MSI gaming laptop with RTX 3060, 16GB RAM, 1TB SSD. Perfect for gaming and graphic design. Includes cooling pad.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTnR6byyEpSx8_odMbz0oV_KEAgDzBdFOgfDA&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTnR6byyEpSx8_odMbz0oV_KEAgDzBdFOgfDA&s",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "1" },
    category: "Electronics",
    condition: "Good",
    location: "Mbwa Kali",
    postedAt: new Date("2025-03-19T16:20:00"),
    views: 29,
  },
  {
    id: "16",
    title: "iPhone 13 Pro - 256GB",
    price: "KSh 65,000",
    description:
      "iPhone 13 Pro in graphite color. 256GB storage. Battery health at 92%. Includes original accessories and box.",
    image: "/placeholder.svg?height=300&width=400",
    images: ["/placeholder.svg?height=600&width=800", "/placeholder.svg?height=600&width=800"],
    seller: { sellerId: "6" },
    category: "Phones",
    condition: "Good",
    location: "College Campus",
    postedAt: new Date("2025-03-22T10:10:00"),
    views: 38,
  },
  {
    id: "17",
    title: "Lenovo ThinkPad X1 Carbon",
    price: "KSh 55,000",
    description:
      "Lenovo ThinkPad X1 Carbon 9th Gen. Intel Core i7, 16GB RAM, 512GB SSD. Perfect for business and students. Battery life is excellent, keyboard is one of the best.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQNJv7PYOd9UrWQjGOLRbJVSVV-xyNYrMM9Uw&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQNJv7PYOd9UrWQjGOLRbJVSVV-xyNYrMM9Uw&s",
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYRomgAcc7JT_4LDR-RegNdcHT1Ooz8gj0AIgufoXClz6wYbLSSusiJoIuW35HYpNBT_Y&usqp=CAU",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "5" },
    category: "Electronics",
    condition: "Excellent",
    location: "College Campus",
    postedAt: new Date("2025-03-18T13:35:00"),
    views: 42,
  },
  {
    id: "18",
    title: "Samsung Galaxy S22 Ultra",
    price: "KSh 75,000",
    description:
      "Samsung Galaxy S22 Ultra, 256GB storage, 12GB RAM. Used for only 2 months. Perfect condition with all accessories and original box.",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRnTCXXr_lIhIkHHN8jYSGEEKZV_bIbJQe2Uw&s",
    images: [
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRnTCXXr_lIhIkHHN8jYSGEEKZV_bIbJQe2Uw&s",
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ41QFhwwbhYV7C1NgFiuCazNYIOOY0k_eAlw&s",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "2" },
    category: "Phones",
    condition: "Like New",
    location: "Nyawita",
    postedAt: new Date("2025-03-17T15:50:00"),
    views: 56,
  },
  {
    id: "19",
    title: "Medical Textbooks Collection",
    price: "KSh 6,500",
    description:
      "Complete set of medical textbooks for first and second year students. Includes Anatomy, Physiology, Biochemistry, and Pathology. All in excellent condition.",
    image: "/placeholder.svg?height=300&width=400",
    images: [
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "8" },
    category: "Books",
    condition: "Excellent",
    location: "Siriba Campus",
    postedAt: new Date("2025-03-16T11:05:00"),
    views: 31,
  },
  {
    id: "20",
    title: "Double Room with Balcony",
    price: "KSh 12,000/month",
    description:
      "Spacious double room with private balcony, 10 minutes walk from campus. Includes WiFi, water, and electricity. Shared kitchen and bathroom. Security is excellent.",
    image: "/placeholder.svg?height=300&width=400",
    images: [
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
      "/placeholder.svg?height=600&width=800",
    ],
    seller: { sellerId: "4" },
    category: "Accommodation",
    condition: "Good",
    location: "Green Valley",
    postedAt: new Date("2025-03-25T14:00:00"),
    views: 47,
  },
]

// Fix the processProduct function to properly handle seller information
export function processProduct(product: Product): Product {
  if (typeof product.seller === "object" && "sellerId" in product.seller) {
    const sellerId = product.seller.sellerId
    const sellerInfo = getSellerById(sellerId)

    if (sellerInfo) {
      return {
        ...product,
        seller: sellerInfo,
        // Update the relative time based on the actual date
        date: formatRelativeTime(product.postedAt),
      }
    }

    // Fallback if seller not found - use a name instead of "Unknown Seller"
    return {
      ...product,
      seller: { name: `Seller ${sellerId}`, id: sellerId, joinedAt: new Date() },
      date: formatRelativeTime(product.postedAt),
    }
  }

  return {
    ...product,
    date: formatRelativeTime(product.postedAt),
  }
}

// Get products by category
export function getProductsByCategory(categoryName: string) {
  let result = []

  if (categoryName === "all") {
    result = products
  } else {
    result = products.filter((product) => product.category.toLowerCase() === categoryName.toLowerCase())
  }

  return result.map(processProduct)
}

// Get product by ID
export function getProductById(id: string | number) {
  const product = products.find((product) => product.id.toString() === id.toString())
  return product ? processProduct(product) : undefined
}

// Get related products
export function getRelatedProducts(categoryName: string, currentProductId: string | number, limit = 4) {
  const relatedProducts = products
    .filter(
      (product) =>
        product.category.toLowerCase() === categoryName.toLowerCase() &&
        product.id.toString() !== currentProductId.toString(),
    )
    .slice(0, limit)

  return relatedProducts.map(processProduct)
}

// Search products
export function searchProducts(query: string) {
  const searchTerm = query.toLowerCase()
  const filteredProducts = products.filter((product) => {
    // Process the product to ensure seller information is available
    const processedProduct = processProduct(product)

    return (
      processedProduct.title.toLowerCase().includes(searchTerm) ||
      processedProduct.category.toLowerCase().includes(searchTerm) ||
      (typeof processedProduct.seller === "string"
        ? processedProduct.seller.toLowerCase().includes(searchTerm)
        : processedProduct.seller.name.toLowerCase().includes(searchTerm)) ||
      processedProduct.location.toLowerCase().includes(searchTerm) ||
      processedProduct.price.toLowerCase().includes(searchTerm) ||
      (processedProduct.date && processedProduct.date.toLowerCase().includes(searchTerm))
    )
  })

  return filteredProducts
}

