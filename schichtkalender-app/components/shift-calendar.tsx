"use client"

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { CalendarGrid } from './calendar-grid';
import { ShiftButtons } from './shift-buttons';
import { SettingsPanel } from './settings-panel';
import SalaryCalculator from './salary-calculator';
import { motion, AnimatePresence } from 'framer-motion';
import { ShiftData, SalarySettings, ShiftType } from '@/types/shift';

export function ShiftCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedShift, setSelectedShift] = useState<ShiftType>(null);
  const [shifts, setShifts] = useState<ShiftData[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [salarySettings, setSalarySettings] = useState<SalarySettings>({
    baseWage: 3150, // Beispiel: 3150 Euro Monatsgehalt
    paymentType: 'monthly',
    monthlyHours: 160, // 40h/Woche × 4 Wochen = 160h/Monat
    leistungsentgeld: {
      enabled: false,
      percentage: 10 // 10% vom Grundgehalt als Beispiel
    },
    shiftBonuses: {
      frueh: 0,
      spaet: 15,
      nacht: 25,
      urlaub: 0
    },
    nightShiftBonus: {
      enabled: true,
      percentage: 25,
      startTime: "20:00",
      endTime: "06:00"
    },
    weekendBonuses: {
      saturday: 10,
      sunday: 25
    },
    specialPayments: {
      weihnachtsgeld: {
        enabled: true,
        percentage: 50, // 50% des Monatsgehalts als Beispiel
        month: 12 // Dezember
      },
      urlaubsgeld: {
        enabled: true,
        percentage: 30, // 30% des Monatsgehalts als Beispiel
        month: 6 // Juni
      }
    },
    taxSettings: {
      taxClass: 1,
      churchTax: false,
      childAllowance: 0,
      solidarityTax: true,
      hasChildren: false,
      bundesland: 'thueringen'
    },
    showNetCalculation: false
  });

  console.log('ShiftCalendar initialized with:', { currentDate, shifts: shifts.length });

  const navigateMonth = (direction: 'prev' | 'next') => {
    console.log('Navigating month:', direction);
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      console.log('New date:', newDate);
      return newDate;
    });
  };

  const handleDayClick = (date: Date) => {
    if (!selectedShift) return;
    
    // ✅ KORREKT: Lokales Datum ohne UTC-Konvertierung verwenden!
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    console.log(`Day clicked: ${dateStr} Selected shift: ${selectedShift}`);
    console.log('Day clicked:', dateStr, 'Selected shift:', selectedShift);
    
    setShifts(prev => {
      const existing = prev.find(s => s.date === dateStr);
      if (existing) {
        if (existing.type === selectedShift) {
          // Remove shift if clicking same type
          console.log('Removing shift for date:', dateStr);
          return prev.filter(s => s.date !== dateStr);
        } else {
          // Update existing shift
          console.log('Updating shift for date:', dateStr, 'to:', selectedShift);
          return prev.map(s => 
            s.date === dateStr 
              ? { ...s, type: selectedShift, hours: getDefaultHours(selectedShift) }
              : s
          );
        }
      } else {
        // Add new shift
        console.log('Adding new shift for date:', dateStr, 'type:', selectedShift);
        return [...prev, { 
          date: dateStr, 
          type: selectedShift,
          hours: getDefaultHours(selectedShift)
        }];
      }
    });
  };

  const getDefaultHours = (shiftType: ShiftType): number => {
    switch (shiftType) {
      case 'frueh': return 8;
      case 'spaet': return 8;
      case 'nacht': return 10;
      case 'urlaub': return 8;
      case 'frei': return 0; // Freier Tag = 0 Stunden, nicht bezahlt
      default: return 8;
    }
  };

  const monthNames = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];

  const currentMonthName = monthNames[currentDate.getMonth()];
  const currentYear = currentDate.getFullYear();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              📅 Schichtkalender Pro
            </h1>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center gap-2 hover:bg-blue-50 border-blue-200"
            >
              <Settings className="w-4 h-4" />
              Einstellungen
            </Button>
          </div>
          
          {/* Month Navigation */}
          <div className="flex items-center justify-center gap-4 mb-6">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigateMonth('prev')}
              className="hover:bg-blue-50 border-blue-200"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="text-2xl font-semibold text-slate-700 min-w-[200px] text-center">
              {currentMonthName} {currentYear}
            </h2>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigateMonth('next')}
              className="hover:bg-blue-50 border-blue-200"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Shift Buttons */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            <ShiftButtons 
              selectedShift={selectedShift}
              onShiftSelect={setSelectedShift}
            />
          </motion.div>

          {/* Main Calendar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            <Card className="p-6 shadow-xl border-0 bg-white/95 backdrop-blur-sm">
              <CalendarGrid
                currentDate={currentDate}
                shifts={shifts}
                onDayClick={handleDayClick}
                selectedShift={selectedShift}
              />
            </Card>
          </motion.div>

          {/* Right Sidebar - Salary Calculator */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-1"
          >
            <SalaryCalculator
              shifts={shifts}
              currentDate={currentDate}
              salarySettings={salarySettings}
            />
          </motion.div>
        </div>

        {/* Settings Panel Overlay */}
        <AnimatePresence>
          {showSettings && (
            <SettingsPanel
              settings={salarySettings}
              onSettingsChange={setSalarySettings}
              onClose={() => setShowSettings(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}