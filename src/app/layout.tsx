import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { SidebarNavigation } from "@/components/sidebar-navigation"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Project Ananse - Heavy-Lifter Agent",
  description: "AI-powered risk detection system for customs and border protection",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="flex h-screen bg-background">
          <SidebarNavigation />
          <main className="flex-1 flex flex-col overflow-hidden">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}