import Link from "next/link"

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center pixel-grid max-w-md mx-auto">
      <div className="col-span-1 w-full pixel-card text-center">
        <h1 className="title-pixel text-4xl mb-4">404</h1>
        <p className="subtitle-pixel mb-4">PAGE NOT FOUND</p>
        <p className="text-sm mb-6">The page you're looking for doesn't exist in the Python City.</p>
        <Link href="/" className="pixel-button w-full">
          BACK HOME
        </Link>
      </div>
    </div>
  )
}
