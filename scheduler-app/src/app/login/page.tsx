'use client'

import { createClient } from '@/utils/supabase/client' // Client component client
import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function LoginPage() {
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        router.push('/');
        router.refresh();
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase, router])

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-center text-gray-900">
          Sign in to FireShift
        </h2>
        <Auth
          supabaseClient={supabase}
          appearance={{ theme: ThemeSupa }}
          providers={['google', 'github']} // Example providers, configure as needed in Supabase dashboard
          redirectTo={`${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`} // Ensure this callback route is set up
          socialLayout="horizontal"
          onlyThirdPartyProviders={false} // Set true if you ONLY want OAuth providers
        />
      </div>
    </div>
  )
} 