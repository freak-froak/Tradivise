import { useState, useRef, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import { format, startOfDay, endOfDay, subDays, startOfMonth, endOfMonth, startOfYear, endOfYear, subMonths, subYears } from 'date-fns';
import 'react-datepicker/dist/react-datepicker.css';
import './DarkRangePicker.css';

interface DatePreset {
  id: string;
  label: string;
  start: Date;
  end: Date;
}

const datePresets: DatePreset[] = [
  {
    id: 'today',
    label: 'Today',
    start: startOfDay(new Date()),
    end: endOfDay(new Date()),
  },
  {
    id: 'yesterday',
    label: 'Yesterday',
    start: startOfDay(subDays(new Date(), 1)),
    end: endOfDay(subDays(new Date(), 1)),
  },
  {
    id: 'last7days',
    label: 'Last 7 Days',
    start: startOfDay(subDays(new Date(), 7)),
    end: endOfDay(new Date()),
  },
  {
    id: 'last30days',
    label: 'Last 30 Days',
    start: startOfDay(subDays(new Date(), 30)),
    end: endOfDay(new Date()),
  },
  {
    id: 'thisMonth',
    label: 'This Month',
    start: startOfMonth(new Date()),
    end: endOfMonth(new Date()),
  },
  {
    id: 'lastMonth',
    label: 'Last Month',
    start: startOfMonth(subMonths(new Date(), 1)),
    end: endOfMonth(subMonths(new Date(), 1)),
  },
  {
    id: 'last12months',
    label: 'Last 12 Months',
    start: startOfDay(subMonths(new Date(), 12)),
    end: endOfDay(new Date()),
  },
  {
    id: 'lastYear',
    label: 'Last Year',
    start: startOfYear(subYears(new Date(), 1)),
    end: endOfYear(subYears(new Date(), 1)),
  },
  {
    id: 'ytd',
    label: 'YTD',
    start: startOfYear(new Date()),
    end: endOfDay(new Date()),
  },
];

interface DateRangePickerProps {
  value?: { start: Date | null; end: Date | null };
  onChange?: (range: { start: Date | null; end: Date | null }) => void;
}

export default function DarkRangePicker({ value, onChange }: DateRangePickerProps) {
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [startDate, setStartDate] = useState<Date | null>(value?.start || null);
  const [endDate, setEndDate] = useState<Date | null>(value?.end || null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setShowDatePicker(false);
      }
    }

    if (showDatePicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDatePicker]);

  useEffect(() => {
    if (value?.start && value?.end) {
      setStartDate(value.start);
      setEndDate(value.end);
      updatePresetFromDates(value.start, value.end);
    } else {
      setStartDate(null);
      setEndDate(null);
      setSelectedPreset('');
    }
  }, [value]);

  useEffect(() => {
    if (showDatePicker && pickerRef.current) {
      const adjustPopupPosition = () => {
        const popup = pickerRef.current?.querySelector('.calendar-popup') as HTMLElement;
        if (popup) {
          const rect = popup.getBoundingClientRect();
          const viewportWidth = window.innerWidth;
          
          // If popup goes off-screen to the right, adjust left position
          if (rect.right > viewportWidth) {
            const overflow = rect.right - viewportWidth;
            popup.style.left = `${-overflow - 10}px`;
          }
          
          // If popup goes off-screen to the left, adjust left position
          if (rect.left < 0) {
            popup.style.left = `${Math.abs(rect.left) + 10}px`;
          }
        }
      };

      // Adjust position after the popup is rendered
      setTimeout(adjustPopupPosition, 0);
      
      // Also adjust on window resize
      window.addEventListener('resize', adjustPopupPosition);
      return () => window.removeEventListener('resize', adjustPopupPosition);
    }
  }, [showDatePicker]);

  const updatePresetFromDates = (start: Date, end: Date) => {
    for (const preset of datePresets) {
      if (
        format(start, 'yyyy-MM-dd') === format(preset.start, 'yyyy-MM-dd') &&
        format(end, 'yyyy-MM-dd') === format(preset.end, 'yyyy-MM-dd')
      ) {
        setSelectedPreset(preset.id);
        return;
      }
    }
    setSelectedPreset('custom');
  };

  const handleTogglePicker = () => {
    setShowDatePicker(!showDatePicker);
  };

  const handlePresetSelect = (preset: DatePreset) => {
    setSelectedPreset(preset.id);
    setStartDate(preset.start);
    setEndDate(preset.end);
  };

  const handleDateChange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates;
    setStartDate(start);
    setEndDate(end);
    
    if (start && end) {
      setSelectedPreset('custom');
    }
  };

  const handleApply = () => {
    if (startDate && endDate) {
      onChange?.({
        start: startDate,
        end: endDate,
      });
    } else {
      // Clear date range if no selection
      onChange?.({
        start: null,
        end: null,
      });
    }
    setShowDatePicker(false);
  };

  const handleCancel = () => {
    // Reset to current filter values
    if (value?.start && value?.end) {
      setStartDate(value.start);
      setEndDate(value.end);
      updatePresetFromDates(value.start, value.end);
    } else {
      setStartDate(null);
      setEndDate(null);
      setSelectedPreset('');
    }
    setShowDatePicker(false);
  };

  const displayRange = startDate && endDate
    ? `${format(startDate, 'MMM dd, yyyy')} - ${format(endDate, 'MMM dd, yyyy')}`
    : 'From - To';

  return (
    <div className="date-range-picker" ref={pickerRef}>
      <button 
        onClick={handleTogglePicker}
        className="date-range-btn"
      >
        📅 {displayRange}
      </button>
      
      {showDatePicker && (
        <div className="calendar-popup">
          <div className="calendar-container">
            {/* Preset List */}
            <div className="presets-container">
              <div className="presets-list">
                {datePresets.map((preset) => (
                  <div
                    key={preset.id}
                    onClick={() => handlePresetSelect(preset)}
                    className={`preset-item ${selectedPreset === preset.id ? 'selected' : ''}`}
                  >
                    {selectedPreset === preset.id && (
                      <span>✓</span>
                    )}
                    {preset.label}
                  </div>
                ))}
                <div
                  onClick={() => setSelectedPreset('custom')}
                  className={`preset-item ${selectedPreset === 'custom' ? 'selected' : ''}`}
                >
                  {selectedPreset === 'custom' && (
                    <span>✓</span>
                  )}
                  Custom Range
                </div>
              </div>
            </div>

            {/* Calendar */}
            <div className="calendar-wrapper">
              <DatePicker
                selected={startDate}
                onChange={handleDateChange}
                startDate={startDate}
                endDate={endDate}
                selectsRange
                inline
                monthsShown={2}
                calendarClassName="dark-datepicker"
                dayClassName={(date) => {
                  const isToday = 
                    date.getDate() === new Date().getDate() &&
                    date.getMonth() === new Date().getMonth() &&
                    date.getFullYear() === new Date().getFullYear();
                  return isToday ? 'today' : '';
                }}
                shouldCloseOnSelect={false}
                renderDayContents={(day, date) => {
                  const isInRange = startDate && endDate && date && 
                    date >= startDate && date <= endDate;
                  return (
                    <span className={isInRange ? 'in-range' : ''}>
                      {day}
                    </span>
                  );
                }}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="picker-footer">
            <span style={{ color: '#ccc', fontSize: '14px' }}>
              {startDate && endDate 
                ? `${format(startDate, 'MMM dd, yyyy')} - ${format(endDate, 'MMM dd, yyyy')}`
                : 'Select date range'}
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                onClick={handleCancel}
                className="cancel-btn"
              >
                Cancel
              </button>
              <button 
                onClick={handleApply}
                className="submit-btn"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}