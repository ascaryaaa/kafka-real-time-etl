import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Source Database Dashboard',
  description: 'Dashboard for source database management',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body>{children}</body>
    </html>
  )
}