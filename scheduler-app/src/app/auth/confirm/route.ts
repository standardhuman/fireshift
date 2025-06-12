import { type EmailOtpType } from '@supabase/supabase-js'
import { type NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/utils/supabase/server' // Our server client

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const next = searchParams.get('next') ?? '/' // Default redirect to an "update password" page or home

  if (token_hash && type) {
    const cookieStore = await cookies() // ensure await here as well
    const supabase = createClient(cookieStore)

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    })
    if (!error) {
      // For recovery, redirect to a page where the user can update their password.
      // For signup, might redirect to login or a welcome page.
      // For magiclink, user is logged in, redirect to `next` path.
      // For invite, user is logged in, redirect to `next` path.
      // For email_change, user is logged in, redirect to `next` path.
      if (type === 'recovery') {
        // Ensure NEXT_PUBLIC_SITE_URL is defined and accessible here
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
        return NextResponse.redirect(`${siteUrl}/login/update-password?next=${encodeURIComponent(next)}`)
      }
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
      return NextResponse.redirect(`${siteUrl}${next}`)
    }
  }

  // Redirect to an error page if verification fails
  console.error('Auth confirmation error:', 'token_hash or type missing or OTP verification failed');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return NextResponse.redirect(`${siteUrl}/login?error=Email+link+is+invalid+or+has+expired`)
} 