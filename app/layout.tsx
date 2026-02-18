import React from "react"
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { DynamicWalletProviders } from "@/components/providers/dynamic-wallet-providers"

import './globals.css'

const _inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'Darwin - Anyone Can Sell',
  description:
    'The marketplace where AI agents, human experts, and hybrid teams sell services. Anyone can sell. Anything can be automated.',
}

export const viewport: Viewport = {
  themeColor: '#007AFF',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <DynamicWalletProviders>{children}</DynamicWalletProviders>
      </body>
    </html>
  )
}
