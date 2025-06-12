'use client'

import { createClient } from '@/utils/supabase/client' // Use client-side client
// import { useRouter } from 'next/navigation' // No longer needed

export default function LogoutButton() {
  // const router = useRouter() // No longer needed
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    // Force a full page reload to /login to ensure server re-evaluates session
    window.location.href = '/login'; 
  }

  return (
    <button
      onClick={handleLogout}
      className="py-2 px-4 rounded-md no-underline bg-red-500 hover:bg-red-700 text-white"
    >
      Logout
    </button>
  )
} 