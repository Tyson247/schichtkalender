"use client"

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ShiftData, ShiftType } from '@/types/shift';

interface CalendarGridProps {
  currentDate: Date;
  shifts: ShiftData[];
  onDayClick: (date: Date) => void;
  selectedShift: ShiftType;
}

export function CalendarGrid({ currentDate, shifts, onDayClick, selectedShift }: CalendarGridProps) {
  console.log('CalendarGrid rendering for:', currentDate, 'with shifts:', shifts.length);

  const getDaysInMonth = (date: Date): (Date | null)[] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    // Get first day of month and what day of week it starts on
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    // Sunday = 0, Monday = 1, etc. Convert to Monday = 0, Sunday = 6
    const startDayOfWeek = (firstDay.getDay() + 6) % 7;
    
    console.log('Month details:', { year, month, daysInMonth, startDayOfWeek, firstDay });
    
    const days: (Date | null)[] = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const getShiftForDate = (date: Date): ShiftData | undefined => {
    // ✅ KORREKT: Lokales Datum ohne UTC-Konvertierung verwenden!
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    return shifts.find(shift => shift.date === dateStr);
  };

  const getShiftColor = (shiftType: ShiftType) => {
    switch (shiftType) {
      case 'frueh':
        return 'bg-shift-frueh hover:bg-shift-frueh-dark text-white';
      case 'spaet':
        return 'bg-shift-spaet hover:bg-shift-spaet-dark text-white';
      case 'nacht':
        return 'bg-shift-nacht hover:bg-shift-nacht-dark text-white';
      case 'urlaub':
        return 'bg-shift-urlaub hover:bg-shift-urlaub-dark text-white';
      default:
        return 'bg-white hover:bg-slate-50 text-slate-700';
    }
  };

  const getShiftLabel = (shiftType: ShiftType) => {
    switch (shiftType) {
      case 'frueh': return 'F';
      case 'spaet': return 'S';
      case 'nacht': return 'N';
      case 'urlaub': return 'U';
      default: return '';
    }
  };

  const days = getDaysInMonth(currentDate);
  const today = new Date();
  const weekDays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  return (
    <div className="w-full">
      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {weekDays.map((day, index) => (
          <div key={day} className={`text-center text-sm font-bold py-2 rounded-lg ${
            index >= 5 ? 'text-red-600 bg-red-100' : 'text-slate-600 bg-slate-50'
          }`}>
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Days */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((date, index) => {
          if (!date) {
            return <div key={`empty-${index}`} className="aspect-square" />;
          }

          const shift = getShiftForDate(date);
          const isToday = date.toDateString() === today.toDateString();
          const isPast = date < today && !isToday;
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;

          return (
            <motion.button
              key={date.toISOString()}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onDayClick(date)}
              className={cn(
                "aspect-square flex flex-col items-center justify-center rounded-lg border transition-all duration-200 relative",
                shift?.type ? getShiftColor(shift.type) : isWeekend ? "bg-red-50 hover:bg-red-100 text-red-700 border-red-200" : "bg-white hover:bg-slate-50 text-slate-700",
                isToday && "ring-2 ring-primary ring-offset-2",
                isPast && !shift?.type && "opacity-50",
                selectedShift && "cursor-pointer hover:shadow-md",
                !selectedShift && "cursor-default"
              )}
            >
              <span className={cn(
                "text-sm font-medium",
                isToday && !shift?.type && "text-primary font-bold",
                isWeekend && !shift?.type && "text-red-600 font-bold"
              )}>
                {date.getDate()}
              </span>
              {isWeekend && !shift && (
                <span className="text-xs text-red-500 font-bold">
                  {date.getDay() === 0 ? 'SO' : 'SA'}
                </span>
              )}
              
              {shift && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="text-xs font-bold mt-1"
                >
                  {getShiftLabel(shift.type)}
                </motion.span>
              )}

              {/* Selected shift preview */}
              {selectedShift && !shift && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.3 }}
                  className={cn(
                    "absolute inset-0 rounded-lg",
                    getShiftColor(selectedShift).split(' ')[0]
                  )}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}