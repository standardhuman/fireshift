import { cookies } from 'next/headers'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export const dynamic = 'force-dynamic'; // Ensure it's re-evaluated

export default async function DashboardPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?message=Please log in to view the dashboard')
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      <p className="mb-4">Welcome, {user.email}!</p>
      <p className="mb-4">This is a protected page. Only logged-in users can see this.</p>
      <p>
        <Link href="/" className="text-blue-500 hover:underline">
          Go back to Home
        </Link>
      </p>
    </div>
  )
} 