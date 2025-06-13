import { ScheduleDisplayAssignment, ExportOptions } from '@/types/schedule-display';
import { formatDate, formatTime } from '@/lib/schedule-utils';

export class ExportService {
  /**
   * Export assignments to CSV format
   */
  static exportToCSV(assignments: ScheduleDisplayAssignment[], options: ExportOptions = { format: 'csv' }): void {
    const defaultFields = ['date', 'start_time', 'end_time', 'shift_type', 'lead_name', 'position', 'duration'];
    const fields = options.includeFields || defaultFields;
    
    // Create header row
    const headers = fields.map(field => {
      switch (field) {
        case 'date': return 'Date';
        case 'start_time': return 'Start Time';
        case 'end_time': return 'End Time';
        case 'shift_type': return 'Shift Type';
        case 'lead_name': return 'Lead Name';
        case 'position': return 'Position';
        case 'duration': return 'Duration (hours)';
        case 'lead_id': return 'Lead ID';
        case 'shift_id': return 'Shift ID';
        default: return field;
      }
    });

    // Create data rows
    const rows = assignments.map(assignment => {
      return fields.map(field => {
        switch (field) {
          case 'date':
            return assignment.shift ? formatDate(new Date(assignment.shift.start_time)) : '';
          case 'start_time':
            return assignment.shift ? formatTime(assignment.shift.start_time) : '';
          case 'end_time':
            return assignment.shift ? formatTime(assignment.shift.end_time) : '';
          case 'shift_type':
            return assignment.shift?.shift_type || '';
          case 'lead_name':
            return assignment.lead?.name || '';
          case 'position':
            return assignment.position || '';
          case 'duration':
            if (assignment.shift) {
              const hours = (new Date(assignment.shift.end_time).getTime() - 
                           new Date(assignment.shift.start_time).getTime()) / (1000 * 60 * 60);
              return hours.toFixed(1);
            }
            return '';
          case 'lead_id':
            return assignment.user_id || '';
          case 'shift_id':
            return assignment.shift_id || '';
          default:
            return '';
        }
      });
    });

    // Convert to CSV format
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Download file
    this.downloadFile(csvContent, 'schedule-export.csv', 'text/csv');
  }

  /**
   * Export assignments to iCal format
   */
  static exportToICal(assignments: ScheduleDisplayAssignment[], options: ExportOptions = { format: 'ical' }): void {
    let icalContent = 'BEGIN:VCALENDAR\n';
    icalContent += 'VERSION:2.0\n';
    icalContent += 'PRODID:FireShift Scheduler\n';
    icalContent += 'CALSCALE:GREGORIAN\n';
    icalContent += 'METHOD:PUBLISH\n';

    assignments.forEach(assignment => {
      if (assignment.shift && assignment.id) {
        const startDate = new Date(assignment.shift.start_time);
        const endDate = new Date(assignment.shift.end_time);
        
        // Format dates for iCal (YYYYMMDDTHHMMSSZ)
        const formatICalDate = (date: Date) => {
          return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        };
        
        icalContent += 'BEGIN:VEVENT\n';
        icalContent += `UID:${assignment.id}@fireshift.com\n`;
        icalContent += `DTSTART:${formatICalDate(startDate)}\n`;
        icalContent += `DTEND:${formatICalDate(endDate)}\n`;
        icalContent += `DTSTAMP:${formatICalDate(new Date())}\n`;
        icalContent += `SUMMARY:${assignment.shift.shift_type} Shift\n`;
        
        let description = `Position: ${assignment.position || 'Unassigned'}`;
        if (assignment.lead?.name) {
          description += `\\nLead: ${assignment.lead.name}`;
        }
        icalContent += `DESCRIPTION:${description}\n`;
        
        icalContent += `LOCATION:Event Venue\n`;
        icalContent += 'END:VEVENT\n';
      }
    });
    
    icalContent += 'END:VCALENDAR';
    
    // Download file
    this.downloadFile(icalContent, 'schedule.ics', 'text/calendar');
  }

  /**
   * Generate PDF export (placeholder for now - would need react-pdf)
   */
  static async exportToPDF(assignments: ScheduleDisplayAssignment[], options: ExportOptions = { format: 'pdf' }): Promise<void> {
    // This would require installing and implementing react-pdf
    // For now, we'll create a simple HTML version that can be printed
    
    const htmlContent = this.generatePrintableHTML(assignments, options);
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    }
  }

  /**
   * Generate printable HTML version
   */
  private static generatePrintableHTML(assignments: ScheduleDisplayAssignment[], options: ExportOptions): string {
    const template = options.template || 'detailed';
    const title = 'FireShift Schedule';
    const generatedDate = new Date().toLocaleDateString();
    
    // Group assignments by date
    const groupedByDate = new Map<string, ScheduleDisplayAssignment[]>();
    assignments.forEach(assignment => {
      if (assignment.shift) {
        const dateKey = new Date(assignment.shift.start_time).toDateString();
        if (!groupedByDate.has(dateKey)) {
          groupedByDate.set(dateKey, []);
        }
        groupedByDate.get(dateKey)!.push(assignment);
      }
    });

    const sortedDates = Array.from(groupedByDate.keys()).sort((a, b) => 
      new Date(a).getTime() - new Date(b).getTime()
    );

    let tableRows = '';
    
    if (template === 'compact') {
      // Compact format - one row per assignment
      tableRows = assignments.map(assignment => `
        <tr>
          <td>${assignment.shift ? formatDate(new Date(assignment.shift.start_time)) : ''}</td>
          <td>${assignment.shift ? assignment.shift.shift_type : ''}</td>
          <td>${assignment.shift ? formatTime(assignment.shift.start_time) : ''} - ${assignment.shift ? formatTime(assignment.shift.end_time) : ''}</td>
          <td>${assignment.lead?.name || ''}</td>
          <td>${assignment.position || ''}</td>
        </tr>
      `).join('');
    } else {
      // Detailed format - grouped by date
      tableRows = sortedDates.map(dateKey => {
        const dayAssignments = groupedByDate.get(dateKey)!;
        const dateHeader = `
          <tr class="date-header">
            <td colspan="5"><strong>${formatDate(new Date(dateKey))}</strong></td>
          </tr>
        `;
        
        const dayRows = dayAssignments.map(assignment => `
          <tr>
            <td></td>
            <td>${assignment.shift?.shift_type || ''}</td>
            <td>${assignment.shift ? formatTime(assignment.shift.start_time) : ''} - ${assignment.shift ? formatTime(assignment.shift.end_time) : ''}</td>
            <td>${assignment.lead?.name || ''}</td>
            <td>${assignment.position || ''}</td>
          </tr>
        `).join('');
        
        return dateHeader + dayRows;
      }).join('');
    }

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title}</title>
        <style>
          @media print {
            body { margin: 0; }
            .no-print { display: none; }
          }
          
          body {
            font-family: Arial, sans-serif;
            margin: 20px;
            font-size: 12px;
          }
          
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 10px;
          }
          
          .header h1 {
            margin: 0;
            color: #333;
          }
          
          .header p {
            margin: 5px 0;
            color: #666;
          }
          
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
          }
          
          th, td {
            border: 1px solid #ddd;
            padding: 8px;
            text-align: left;
            vertical-align: top;
          }
          
          th {
            background-color: #f5f5f5;
            font-weight: bold;
          }
          
          .date-header td {
            background-color: #e8f4f8;
            font-weight: bold;
            border-top: 2px solid #333;
          }
          
          .footer {
            margin-top: 30px;
            text-align: center;
            color: #666;
            font-size: 10px;
            border-top: 1px solid #ddd;
            padding-top: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${title}</h1>
          <p>Generated on ${generatedDate}</p>
          <p>${assignments.length} total assignments</p>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Shift Type</th>
              <th>Time</th>
              <th>Lead</th>
              <th>Position</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        
        <div class="footer">
          <p>Generated by FireShift Scheduler • ${new Date().toISOString()}</p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Utility function to download a file
   */
  private static downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Get custom fields for CSV export
   */
  static getAvailableFields(): { key: string; label: string; description?: string }[] {
    return [
      { key: 'date', label: 'Date', description: 'Shift date' },
      { key: 'start_time', label: 'Start Time', description: 'Shift start time' },
      { key: 'end_time', label: 'End Time', description: 'Shift end time' },
      { key: 'shift_type', label: 'Shift Type', description: 'Type of shift (Grave, Morning, Noon, Swing)' },
      { key: 'lead_name', label: 'Lead Name', description: 'Name of assigned lead' },
      { key: 'position', label: 'Position', description: 'Position within shift' },
      { key: 'duration', label: 'Duration', description: 'Shift duration in hours' },
      { key: 'lead_id', label: 'Lead ID', description: 'Internal lead identifier' },
      { key: 'shift_id', label: 'Shift ID', description: 'Internal shift identifier' }
    ];
  }
}