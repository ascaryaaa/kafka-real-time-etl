import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Destination Database Dashboard',
  description: 'Dashboard for filtered destination database',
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