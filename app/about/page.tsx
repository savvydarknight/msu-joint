"use client"

import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth/auth-context"

export default function AboutPage() {
  const { user } = useAuth()
  return (
    <div className="container py-12 px-6">
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="space-y-4 text-center">
          <h1 className="text-4xl font-bold tracking-tight">About MSU Joint</h1>
          <p className="text-xl text-muted-foreground">Connecting Maseno University comrades since 2023</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Our Mission</h2>
            <p className="text-muted-foreground">
              MSU Joint was created with a simple mission: to provide a dedicated platform for Maseno University
              students to buy and sell items directly with each other, without middlemen or unnecessary fees.
            </p>
            <p className="text-muted-foreground">
              We believe in creating a community-driven marketplace that makes it easy for students to find what they
              need at affordable prices, while also providing an opportunity for others to sell items they no longer
              need.
            </p>
          </div>
          <div className="relative h-[300px] rounded-lg overflow-hidden">
            <Image
              src="/placeholder.svg?height=600&width=800"
              alt="Maseno University Campus"
              fill
              className="object-cover"
            />
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-bold">How It All Started</h2>
          <p className="text-muted-foreground">
            MSU Joint was founded in 2023 by a group of Maseno University students who recognized the need for a
            dedicated platform where students could easily buy and sell items within the campus community.
          </p>
          <p className="text-muted-foreground">
            What started as a small project has grown into a thriving marketplace that serves thousands of students
            across Maseno University. Our platform has helped facilitate countless transactions, from textbooks and
            electronics to accommodation and clothing.
          </p>
          <p className="text-muted-foreground">
            Today, MSU Joint continues to grow and evolve, always with our core mission in mind: to connect Maseno
            University comrades and make buying and selling as simple and straightforward as possible.
          </p>
        </div>

        <div className="bg-muted rounded-lg p-8 space-y-6">
          <h2 className="text-2xl font-bold">Our Values</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Community</h3>
              <p className="text-sm text-muted-foreground">
                We believe in fostering a strong sense of community among Maseno University students.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Simplicity</h3>
              <p className="text-sm text-muted-foreground">
                We strive to make buying and selling as simple and straightforward as possible.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Trust</h3>
              <p className="text-sm text-muted-foreground">
                We're committed to creating a safe and trustworthy platform for all users.
              </p>
            </div>
          </div>
        </div>

        <div className="text-center space-y-6">
          <h2 className="text-2xl font-bold">Join Our Community</h2>
          <p className="text-muted-foreground">
            Whether you're looking to buy or sell, MSU Joint is the perfect platform for Maseno University students.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/products">
              <Button size="lg" className="transition-all duration-300 hover:scale-105">
                Browse Products
              </Button>
            </Link>
            {!user && (
              <Link href="/auth/register">
                <Button variant="outline" size="lg" className="transition-all duration-300 hover:scale-105">
                  Join Now
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

