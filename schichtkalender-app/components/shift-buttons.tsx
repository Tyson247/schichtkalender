"use client"

import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sun, Sunset, Moon, Plane, X, Clock, Home } from 'lucide-react';
import { ShiftType } from '@/types/shift';
import { cn } from '@/lib/utils';

interface ShiftButtonsProps {
  selectedShift: ShiftType;
  onShiftSelect: (shift: ShiftType) => void;
}

export function ShiftButtons({ selectedShift, onShiftSelect }: ShiftButtonsProps) {
  console.log('ShiftButtons rendered with selectedShift:', selectedShift);

  const shifts = [
    {
      type: 'frueh' as const,
      label: 'Frühschicht',
      time: '6:00 - 14:00',
      icon: Sun,
      color: 'from-shift-frueh to-shift-frueh-light',
      borderColor: 'border-shift-frueh'
    },
    {
      type: 'spaet' as const,
      label: 'Spätschicht',
      time: '14:00 - 22:00',
      icon: Sunset,
      color: 'from-shift-spaet to-shift-spaet-light',
      borderColor: 'border-shift-spaet'
    },
    {
      type: 'nacht' as const,
      label: 'Nachtschicht',
      time: '22:00 - 6:00',
      icon: Moon,
      color: 'from-shift-nacht to-shift-nacht-light',
      borderColor: 'border-shift-nacht'
    },
    {
      type: 'urlaub' as const,
      label: 'Urlaub',
      time: 'Ganztägig',
      icon: Plane,
      color: 'from-shift-urlaub to-shift-urlaub-light',
      borderColor: 'border-shift-urlaub'
    },
    {
      type: 'frei' as const,
      label: 'Freier Tag',
      time: 'Persönliches Wochenende',
      icon: Home,
      color: 'from-green-500 to-emerald-500',
      borderColor: 'border-green-500'
    }
  ];

  return (
    <Card className="p-6 shadow-2xl border-0 glass-card backdrop-blur-xl">
      <motion.div 
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center gap-3 mb-6"
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
          <Clock className="w-4 h-4 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-100">Schichttyp wählen</h3>
          <p className="text-sm text-slate-400">
            {selectedShift ? 'Klicke auf Tage im Kalender' : 'Wähle einen Schichttyp aus'}
          </p>
        </div>
      </motion.div>

      <div className="space-y-3">
        {shifts.map((shift, index) => {
          const Icon = shift.icon;
          const isSelected = selectedShift === shift.type;
          
          return (
            <motion.div
              key={shift.type}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Button
                onClick={() => onShiftSelect(isSelected ? null : shift.type)}
                className={cn(
                  "w-full h-auto p-4 text-left relative overflow-hidden transition-all duration-300",
                  isSelected 
                    ? `bg-gradient-to-r ${shift.color} text-white border-2 ${shift.borderColor} shadow-xl scale-105` 
                    : "glass-card border-white/20 text-slate-300 hover:text-white hover:bg-white/10 hover:border-white/30"
                )}
                variant="ghost"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center space-x-3">
                    <div className={cn(
                      "p-2 rounded-lg",
                      isSelected ? "bg-white/20" : "bg-white/10"
                    )}>
                      <Icon className={cn(
                        "w-5 h-5",
                        isSelected ? "text-white" : "text-slate-300"
                      )} />
                    </div>
                    <div>
                      <div className="font-medium">{shift.label}</div>
                      <div className={cn(
                        "text-sm",
                        isSelected ? "text-white/80" : "text-slate-400"
                      )}>
                        {shift.time}
                      </div>
                    </div>
                  </div>
                  
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="bg-white/20 rounded-full p-1"
                    >
                      <X className="w-4 h-4 text-white" />
                    </motion.div>
                  )}
                </div>

                {isSelected && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    className="absolute bottom-0 left-0 right-0 h-1 bg-white/30"
                  />
                )}
              </Button>
            </motion.div>
          );
        })}
      </div>

      {selectedShift && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg"
        >
          <p className="text-sm text-blue-700">
            <strong>Tipp:</strong> Klicke auf Kalendertage, um die ausgewählte Schicht zuzuweisen.
            Klicke erneut auf denselben Tag, um die Schicht zu entfernen.
          </p>
        </motion.div>
      )}
    </Card>
  );
}