import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function FAQPage() {
  return (
    <div className="container py-12 px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="space-y-4 text-center">
          <h1 className="text-4xl font-bold tracking-tight">Frequently Asked Questions</h1>
          <p className="text-xl text-muted-foreground">Find answers to common questions about MSU Joint</p>
        </div>

        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="item-1">
            <AccordionTrigger>What is MSU Joint?</AccordionTrigger>
            <AccordionContent>
              MSU Joint is a dedicated marketplace platform for Maseno University students to buy and sell items
              directly with each other. Our platform connects buyers and sellers within the Maseno University community,
              making it easy to find what you need or sell items you no longer use.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-2">
            <AccordionTrigger>How do I create an account?</AccordionTrigger>
            <AccordionContent>
              Creating an account is simple! Click on the "Login/Register" button in the top right corner of the page,
              then select the "Register" tab. Fill in your details, including your name, email, and password, and you're
              good to go!
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-3">
            <AccordionTrigger>Is MSU Joint only for Maseno University students?</AccordionTrigger>
            <AccordionContent>
              Yes, MSU Joint is specifically designed for Maseno University students. While anyone can browse the
              products, you'll need a valid Maseno University email address to create an account and contact sellers.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-4">
            <AccordionTrigger>How do I contact a seller?</AccordionTrigger>
            <AccordionContent>
              When you find a product you're interested in, simply click on it to view the details. On the product page,
              you'll find a "Contact Seller" button that will allow you to get in touch with the seller directly via
              WhatsApp or phone call.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-5">
            <AccordionTrigger>Are there any fees for using MSU Joint?</AccordionTrigger>
            <AccordionContent>
              No, MSU Joint is completely free to use! There are no listing fees, transaction fees, or any other hidden
              charges. We believe in providing a free platform for students to connect and trade with each other.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-6">
            <AccordionTrigger>How do I search for specific products?</AccordionTrigger>
            <AccordionContent>
              You can search for products using the search bar at the top of the page. You can also filter products by
              category, price range, and location to find exactly what you're looking for.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-7">
            <AccordionTrigger>Is it safe to meet with sellers/buyers?</AccordionTrigger>
            <AccordionContent>
              We recommend meeting in public places on or near campus during daylight hours. Popular meeting spots
              include the library, student center, or campus cafeterias. Always let a friend know where you're going and
              who you're meeting.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-8">
            <AccordionTrigger>What if I have a problem with a transaction?</AccordionTrigger>
            <AccordionContent>
              If you encounter any issues with a transaction, please contact our support team at support@msujoint.com.
              We're here to help resolve any problems and ensure a positive experience for all users.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-9">
            <AccordionTrigger>How can I reset my password?</AccordionTrigger>
            <AccordionContent>
              If you've forgotten your password, click on the "Login" button, then select "Forgot password?" You'll be
              prompted to enter your email address, and we'll send you instructions on how to reset your password.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-10">
            <AccordionTrigger>Can I delete my account?</AccordionTrigger>
            <AccordionContent>
              Yes, you can delete your account at any time. Go to your account settings and select "Delete Account."
              Please note that this action is permanent and will remove all your listings and account information from
              our platform.
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <div className="text-center space-y-6 pt-6">
          <h2 className="text-2xl font-bold">Still have questions?</h2>
          <p className="text-muted-foreground">
            If you couldn't find the answer to your question, feel free to contact our support team.
          </p>
          <Link href="/contact">
            <Button className="transition-all duration-300 hover:scale-105">Contact Support</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}

