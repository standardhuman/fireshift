import Link from 'next/link';
import Image from 'next/image';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8 font-[family-name:var(--font-geist-sans)]">
      <main className="flex flex-col gap-8 items-center text-center">
        <Image
          className="dark:invert mb-4"
          src="/next.svg"
          alt="Next.js logo"
          width={180}
          height={38}
          priority
        />
        <h1 className="text-4xl font-bold mb-6">
          Welcome to FireShift Scheduler
        </h1>
        <p className="text-lg mb-8">
          Manage and view shift schedules efficiently.
        </p>
        <Link 
          href="/shifts" 
          className="bg-green-500 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg text-xl"
        >
          View All Shifts
        </Link>
      </main>
      <footer className="mt-12 text-center text-sm text-gray-500">
        <p>FireShift Scheduler App © 2025</p>
      </footer>
    </div>
  );
}
