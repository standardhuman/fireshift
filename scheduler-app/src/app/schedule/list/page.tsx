import ListView from '@/components/schedule/ListView';

export default function ListPage() {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">List View</h2>
        <p className="text-gray-600">
          View all schedule assignments in a sortable and filterable table format.
        </p>
      </div>
      
      <ListView />
    </div>
  );
}