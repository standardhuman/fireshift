import { createClient } from '@/utils/supabase/server'; // Updated import
import Link from 'next/link';
import { cookies } from 'next/headers'; // Import cookies

export const dynamic = 'force-dynamic'; // Force dynamic rendering
// Revalidate this page every 60 seconds
export const revalidate = 60;

interface Shift {
  id: string;
  start_time: string;
  end_time: string;
  shift_type: string;
  positions_available: number;
  created_at: string;
}

async function getShifts() {
  console.log("ShiftsPage: Attempting to get cookieStore...");
  const cookieStore = await cookies();
  console.log("ShiftsPage: cookieStore object:", cookieStore); // Log the object
  if (!cookieStore) {
     console.error("ShiftsPage: cookieStore is actually null/undefined AFTER await cookies()!");
     return []; 
  }
  console.log("ShiftsPage: typeof cookieStore.get:", typeof cookieStore.get); // Check if .get exists

  const supabase = createClient(cookieStore); // Pass it to createClient
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .order('start_time', { ascending: true });

  if (error) {
    console.error('Error fetching shifts:', error);
    // Log the structure of the error if it's not the one we expect
    if (error.message !== "TypeError: Cannot read properties of undefined (reading 'get')") {
      console.error('Unexpected error structure:', JSON.stringify(error, null, 2));
    }
    return [];
  }
  return data as Shift[];
}

export default async function ShiftsPage() {
  const shifts = await getShifts();

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Shifts</h1>
        <Link href="/" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
          Back to Home
        </Link>
      </div>

      {shifts.length === 0 ? (
        <p>No shifts found. The database might be empty or there was an error fetching.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white shadow-md rounded-lg">
            <thead className="bg-gray-800 text-white">
              <tr>
                <th className="py-3 px-4 uppercase font-semibold text-sm text-left">Start Time</th>
                <th className="py-3 px-4 uppercase font-semibold text-sm text-left">End Time</th>
                <th className="py-3 px-4 uppercase font-semibold text-sm text-left">Type</th>
                <th className="py-3 px-4 uppercase font-semibold text-sm text-center">Positions</th>
              </tr>
            </thead>
            <tbody className="text-gray-700">
              {shifts.map((shift) => (
                <tr key={shift.id} className="border-b border-gray-200 hover:bg-gray-100">
                  <td className="py-3 px-4">{new Date(shift.start_time).toLocaleString()}</td>
                  <td className="py-3 px-4">{new Date(shift.end_time).toLocaleString()}</td>
                  <td className="py-3 px-4">{shift.shift_type}</td>
                  <td className="py-3 px-4 text-center">{shift.positions_available}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
} 