import CalendarView from '@/components/schedule/CalendarView';

export default function CalendarPage() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Calendar View</h2>
        <p className="text-gray-600">
          View your schedule in a calendar format with daily, weekly, and monthly views.
        </p>
      </div>
      
      <CalendarView />
    </div>
  );
}