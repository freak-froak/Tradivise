import React, { useState, useRef, useEffect } from 'react'
import DatePicker from 'react-datepicker'
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays, subMonths, subYears } from 'date-fns'
import 'react-datepicker/dist/react-datepicker.css'
import './DateRangePicker.css'

interface DateRange {
  start: Date | null
  end: Date | null
}

interface DateRangePickerProps {
  value?: DateRange
  onChange?: (range: DateRange) => void
}

interface Preset {
  label: string
  getRange: () => DateRange
}

const presets: Preset[] = [
  { label: 'Today', getRange: () => ({ start: startOfDay(new Date()), end: endOfDay(new Date()) }) },
  { label: 'Yesterday', getRange: () => ({ start: startOfDay(subDays(new Date(), 1)), end: endOfDay(subDays(new Date(), 1)) }) },
  { label: 'Last 7 Days', getRange: () => ({ start: startOfDay(subDays(new Date(), 6)), end: endOfDay(new Date()) }) },
  { label: 'Last 30 Days', getRange: () => ({ start: startOfDay(subDays(new Date(), 29)), end: endOfDay(new Date()) }) },
  { label: 'This Month', getRange: () => ({ start: startOfMonth(new Date()), end: endOfMonth(new Date()) }) },
  { label: 'Last Month', getRange: () => ({ start: startOfMonth(subMonths(new Date(), 1)), end: endOfMonth(subMonths(new Date(), 1)) }) },
  { label: 'Last 12 Months', getRange: () => ({ start: startOfDay(subMonths(new Date(), 12)), end: endOfDay(new Date()) }) },
  { label: 'Last Year', getRange: () => ({ start: startOfYear(subYears(new Date(), 1)), end: endOfYear(subYears(new Date(), 1)) }) },
  { label: 'YTD', getRange: () => ({ start: startOfYear(new Date()), end: endOfDay(new Date()) }) },
  { label: 'Custom Range', getRange: () => ({ start: null, end: null }) }
]

export const DateRangePicker: React.FC<DateRangePickerProps> = ({ 
  value = { start: null, end: null }, 
  onChange 
}) => {
  const [show, setShow] = useState(false)
  const [tempRange, setTempRange] = useState<DateRange>(value)
  const [activePreset, setActivePreset] = useState('Today')
  const pickerRef = useRef<HTMLDivElement>(null)

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

  // Update active preset based on current range
  const updateActivePresetFromRange = (range: DateRange) => {
    if (!range.start || !range.end) {
      setActivePreset('Today')
      return
    }

    for (const preset of presets) {
      if (preset.label === 'Custom Range') continue
      
      const presetRange = preset.getRange()
      if (presetRange.start && presetRange.end) {
        if (
          range.start.getTime() === presetRange.start.getTime() &&
          range.end.getTime() === presetRange.end.getTime()
        ) {
          setActivePreset(preset.label)
          return
        }
      }
    }
    
    setActivePreset('Custom Range')
  }

  // Initialize from parent value
  useEffect(() => {
    setTempRange(value)
    updateActivePresetFromRange(value)
  }, [value])

  // Update tempRange when picker opens
  useEffect(() => {
    if (show) {
      setTempRange(value)
      updateActivePresetFromRange(value)
    }
  }, [show, value])

  // Display range text
  const displayRange = value.start && value.end
    ? `${format(value.start, 'MMM d, yyyy')} - ${format(value.end, 'MMM d, yyyy')}`
    : 'Select Date Range'

  // Footer display logic
  const footerDisplay = (() => {
    if (tempRange.start && tempRange.end) {
      return `${format(tempRange.start, 'MMM d, yyyy')} - ${format(tempRange.end, 'MMM d, yyyy')}`
    }
    
    if (activePreset !== 'Custom Range') {
      const preset = presets.find(p => p.label === activePreset)
      if (preset) {
        const range = preset.getRange()
        if (range.start && range.end) {
          return `${format(range.start, 'MMM d, yyyy')} - ${format(range.end, 'MMM d, yyyy')}`
        }
      }
    }
    
    return 'Select date range'
  })()

  // Handle calendar change
  const handleCalendarChange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates
    setTempRange({ start, end })
    setActivePreset('Custom Range')
  }

  // Apply preset with delay
  const applyPreset = async (preset: Preset) => {
    const range = preset.getRange()
    setTempRange(range)
    setActivePreset(preset.label)
    onChange?.(range)
    await delay(500)
    setShow(false)
  }

  // Cancel with delay
  const cancel = async () => {
    setTempRange(value)
    updateActivePresetFromRange(value)
    await delay(150)
    setShow(false)
  }

  // Apply with delay
  const apply = async () => {
    onChange?.(tempRange)
    await delay(500)
    setShow(false)
  }

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        cancel()
      }
    }

    if (show) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [show, value])

  return (
    <div className="date-range-picker" ref={pickerRef}>
      {/* Trigger button */}
      <button 
        type="button" 
        className="picker-trigger" 
        onClick={() => setShow(!show)}
      >
        📅 {displayRange}
      </button>

      {/* Popup */}
      {show && (
        <div className="picker-popup">
          <div className="picker-body">
            {/* Presets List */}
            <ul className="presets">
              {presets.map((preset) => (
                <li
                  key={preset.label}
                  onClick={() => applyPreset(preset)}
                  className={activePreset === preset.label ? 'active' : ''}
                >
                  {activePreset === preset.label && <span className="checkmark">✓</span>}
                  {preset.label}
                </li>
              ))}
            </ul>

            {/* Calendar */}
            <div className="calendar">
              <DatePicker
                selected={tempRange.start}
                onChange={handleCalendarChange}
                startDate={tempRange.start}
                endDate={tempRange.end}
                selectsRange
                monthsShown={2}
                inline
                calendarClassName="date-picker-calendar"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="picker-footer">
            <span>{footerDisplay}</span>
            <div className="footer-actions">
              <button className="btn-cancel" onClick={cancel}>Cancel</button>
              <button className="btn-apply" onClick={apply}>Apply</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}