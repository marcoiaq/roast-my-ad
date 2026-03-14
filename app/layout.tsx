import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Roast My Ad — $9 Brutal Ad Copy Review',
  description: 'Get a brutal, honest AI roast of your Facebook/Instagram ad copy with specific fixes. $9 one-time.',
  openGraph: {
    title: 'Roast My Ad',
    description: 'Your ad is probably losing money. Find out why.',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0a0a0a] text-white antialiased">
        {children}
      </body>
    </html>
  )
}
