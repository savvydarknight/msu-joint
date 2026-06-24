import { formatMemberSince } from "@/utils/date-utils"

export interface Seller {
  id: string
  name: string
  email?: string
  phone?: string
  whatsapp?: string
  joined?: string
  joinedAt: Date // Actual date when joined
  avatar?: string
  bio?: string
  rating?: number
  totalSales?: number
}

export const sellers: Seller[] = [
  {
    id: "1",
    name: "John Doe",
    email: "john.doe@example.com",
    phone: "+254 712 345 678",
    whatsapp: "+254 712 345 678",
    joined: "January 2023",
    joinedAt: new Date("2023-01-15"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Computer Science student at Maseno University. I sell electronics and tech gadgets.",
    rating: 4.8,
    totalSales: 24,
  },
  {
    id: "2",
    name: "Jane Smith",
    email: "jane.smith@example.com",
    phone: "+254 723 456 789",
    whatsapp: "+254 723 456 789",
    joined: "March 2022",
    joinedAt: new Date("2022-03-10"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Business Administration student. I sell phones and accessories.",
    rating: 4.9,
    totalSales: 37,
  },
  {
    id: "3",
    name: "Michael Johnson",
    email: "michael.j@example.com",
    phone: "+254 734 567 890",
    whatsapp: "+254 734 567 890",
    joinedAt: new Date("2023-05-22"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Engineering student specializing in renewable energy. I sell solar products and tech accessories.",
    rating: 4.7,
    totalSales: 18,
  },
  {
    id: "4",
    name: "Sarah Williams",
    email: "sarah.w@example.com",
    phone: "+254 745 678 901",
    whatsapp: "+254 745 678 901",
    joinedAt: new Date("2022-08-05"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Fashion design student. I sell trendy clothing and accessories for students.",
    rating: 4.6,
    totalSales: 42,
  },
  {
    id: "5",
    name: "David Brown",
    email: "david.b@example.com",
    phone: "+254 756 789 012",
    whatsapp: "+254 756 789 012",
    joinedAt: new Date("2021-11-30"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Computer Engineering graduate. I sell refurbished laptops and tech equipment.",
    rating: 4.9,
    totalSales: 56,
  },
  {
    id: "6",
    name: "Emily Davis",
    email: "emily.d@example.com",
    phone: "+254 767 890 123",
    whatsapp: "+254 767 890 123",
    joinedAt: new Date("2023-02-14"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Medical student. I sell medical equipment and textbooks for health sciences.",
    rating: 4.8,
    totalSales: 31,
  },
  {
    id: "7",
    name: "Robert Wilson",
    email: "robert.w@example.com",
    phone: "+254 778 901 234",
    whatsapp: "+254 778 901 234",
    joinedAt: new Date("2022-07-18"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Agriculture student. I sell farming tools and organic products.",
    rating: 4.5,
    totalSales: 27,
  },
  {
    id: "8",
    name: "Jennifer Lee",
    email: "jennifer.l@example.com",
    phone: "+254 789 012 345",
    whatsapp: "+254 789 012 345",
    joinedAt: new Date("2023-09-03"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Graphic design student. I sell art supplies and custom designs.",
    rating: 4.7,
    totalSales: 15,
  },
  {
    id: "9",
    name: "Thomas Taylor",
    email: "thomas.t@example.com",
    phone: "+254 790 123 456",
    whatsapp: "+254 790 123 456",
    joinedAt: new Date("2022-04-25"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Mechanical engineering student. I sell tools and automotive parts.",
    rating: 4.4,
    totalSales: 33,
  },
  {
    id: "10",
    name: "Lisa Anderson",
    email: "lisa.a@example.com",
    phone: "+254 701 234 567",
    whatsapp: "+254 701 234 567",
    joinedAt: new Date("2021-12-10"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Economics student. I sell stationery and study materials.",
    rating: 4.8,
    totalSales: 48,
  },
  {
    id: "11",
    name: "James Martinez",
    email: "james.m@example.com",
    phone: "+254 712 345 679",
    whatsapp: "+254 712 345 679",
    joinedAt: new Date("2023-06-07"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Architecture student. I sell design tools and models.",
    rating: 4.6,
    totalSales: 22,
  },
  {
    id: "12",
    name: "Patricia Robinson",
    email: "patricia.r@example.com",
    phone: "+254 723 456 780",
    whatsapp: "+254 723 456 780",
    joinedAt: new Date("2022-10-19"),
    avatar: "/placeholder.svg?height=100&width=100",
    bio: "Law student. I sell legal textbooks and professional attire.",
    rating: 4.9,
    totalSales: 39,
  }
];

export function getSellerById(id: string): Seller | undefined {
  const seller = sellers.find((seller) => seller.id === id)
  if (seller) {
    return {
      ...seller,
      // Update the "joined" string based on the actual date
      joined: formatMemberSince(seller.joinedAt),
    }
  }
  return undefined
}

