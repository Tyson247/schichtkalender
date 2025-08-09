'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Calculator, Euro, TrendingUp } from 'lucide-react';
import { SalarySettings } from '@/types/shift';

interface SalaryCalculatorProps {
  currentDate: Date;
  shifts: Array<{ date: string; type: string | null; hours?: number }>;
  salarySettings: SalarySettings;
}

export default function SalaryCalculator({ currentDate, shifts, salarySettings }: SalaryCalculatorProps) {
  const calculateMonthlyEarnings = () => {
    const monthlyShifts = shifts.filter(shift => {
      const shiftDate = new Date(shift.date + 'T12:00:00');
      return shiftDate.getMonth() === currentDate.getMonth() && 
             shiftDate.getFullYear() === currentDate.getFullYear();
    });

    // --- REFACTOR: Vereinfachte Stunden- und Lohnberechnung ---
    let totalHours = 0;
    const shiftCounts = { frueh: 0, spaet: 0, nacht: 0, urlaub: 0, frei: 0 };
    
    monthlyShifts.forEach(shift => {
      if (shift.type && shift.hours) {
        totalHours += shift.hours;
        if (shift.type in shiftCounts) {
          shiftCounts[shift.type as keyof typeof shiftCounts]++;
        }
      }
    });

    const fullGrundlohn = salarySettings.baseWage;
    const baseHourlyRate = salarySettings.paymentType === 'monthly'
      ? (fullGrundlohn * 3) / (13 * salarySettings.monthlyHours) // Standardformel für Monatsgehalt
      : fullGrundlohn; // Bei Stundenlohn ist baseWage der Stundenlohn

    // Grundlohn basierend auf Zahlungsart
    const grundlohn = salarySettings.paymentType === 'monthly'
      ? fullGrundlohn // Festes Monatsgehalt, keine Kürzung
      : baseHourlyRate * totalHours; // Lohn pro Stunde

    // Leistungsprämie vom vollen Grundlohn
    let leistungspraemie = 0;
    if (salarySettings.leistungsentgeld?.enabled) {
      // Berechnungsgrundlage ist das Monatsgehalt oder der Lohn aus gearbeiteten Stunden
      const bonusBase = salarySettings.paymentType === 'monthly' ? fullGrundlohn : grundlohn;
      leistungspraemie = bonusBase * (salarySettings.leistungsentgeld.percentage / 100);
    }

    const bruttoGehalt = grundlohn + leistungspraemie;

    // Sonderzahlungen (vom VOLLEN Grundgehalt bei Monatslohn)
    let specialPayment = 0;
    const currentMonth = currentDate.getMonth() + 1;
    if (salarySettings.paymentType === 'monthly') {
      if (salarySettings.specialPayments.weihnachtsgeld.enabled &&
          salarySettings.specialPayments.weihnachtsgeld.month === currentMonth) {
        specialPayment += fullGrundlohn * (salarySettings.specialPayments.weihnachtsgeld.percentage / 100);
      }
      if (salarySettings.specialPayments.urlaubsgeld.enabled &&
          salarySettings.specialPayments.urlaubsgeld.month === currentMonth) {
        specialPayment += fullGrundlohn * (salarySettings.specialPayments.urlaubsgeld.percentage / 100);
      }
    }
    
    const totalTaxableIncome = bruttoGehalt + specialPayment;

    // --- REFACTOR: Zuschlagsberechnung bleibt ähnlich, aber auf Basis des korrekten Stundenlohns ---
    let totalShiftBonuses = 0;
    let totalWeekendBonuses = 0;
    let totalNightShiftBonuses = 0;
    let weekendHours = 0;
    let nightShiftHours = 0;
    const bonusBreakdown = {
      fruehBonus: 0, spaetBonus: 0, nachtBonus: 0, urlaubBonus: 0,
      saturdayBonus: 0, sundayBonus: 0, nightShiftBonus: 0
    };

    monthlyShifts.forEach(shift => {
      if (!shift.type || !shift.hours || shift.type === 'frei') return;

      const hours = shift.hours;
      const shiftDate = new Date(shift.date + 'T12:00:00');
      const jsDay = shiftDate.getDay(); // 0=So, 6=Sa
      const isWeekend = jsDay === 0 || jsDay === 6;
      const basicWageForBonus = baseHourlyRate * hours;

      // Schichtzuschlag
      const shiftBonusPerc = salarySettings.shiftBonuses[shift.type as keyof typeof salarySettings.shiftBonuses] || 0;
      const shiftBonusAmount = basicWageForBonus * (shiftBonusPerc / 100);
      totalShiftBonuses += shiftBonusAmount;
      if (shift.type === 'frueh') bonusBreakdown.fruehBonus += shiftBonusAmount;
      if (shift.type === 'spaet') bonusBreakdown.spaetBonus += shiftBonusAmount;
      if (shift.type === 'nacht') bonusBreakdown.nachtBonus += shiftBonusAmount;

      // Wochenendzuschlag (nicht für Urlaub)
      if (isWeekend && shift.type !== 'urlaub') {
        weekendHours += hours;
        const weekendBonusPerc = jsDay === 0 ? salarySettings.weekendBonuses.sunday : salarySettings.weekendBonuses.saturday;
        const weekendBonusAmount = basicWageForBonus * (weekendBonusPerc / 100);
        totalWeekendBonuses += weekendBonusAmount;
        if (jsDay === 0) bonusBreakdown.sundayBonus += weekendBonusAmount;
        else bonusBreakdown.saturdayBonus += weekendBonusAmount;
      }

      // Nachtschichtzuschlag (vereinfachte Logik)
      if (salarySettings.nightShiftBonus?.enabled && shift.type !== 'urlaub') {
        let nightHours = 0;
        if (shift.type === 'spaet') nightHours = 2; // Annahme: 20-22 Uhr
        else if (shift.type === 'nacht') nightHours = 8; // Annahme: 22-6 Uhr
        
        if (nightHours > 0) {
          const nightBonusAmount = baseHourlyRate * nightHours * (salarySettings.nightShiftBonus.percentage / 100);
          totalNightShiftBonuses += nightBonusAmount;
          bonusBreakdown.nightShiftBonus += nightBonusAmount;
          nightShiftHours += nightHours;
        }
      }
    });

    const totalTaxFreeIncome = totalShiftBonuses + totalWeekendBonuses + totalNightShiftBonuses;

    // --- REFACTOR: Vereinfachte Steuer- und Sozialversicherungsberechnung ---
    const { taxClass, churchTax, hasChildren } = salarySettings.taxSettings;
    
    // Annahmen für eine grobe Schätzung
    let taxRate = 0.25; // Durchschnittlicher Steuersatz
    switch(taxClass) {
      case 1: taxRate = 0.25; break;
      case 2: taxRate = 0.22; break;
      case 3: taxRate = 0.18; break;
      case 4: taxRate = 0.25; break;
      case 5: taxRate = 0.35; break;
      case 6: taxRate = 0.40; break;
    }

    const socialSecurityRate = 0.21; // ca. 21% für Arbeitnehmeranteil
    
    const lohnsteuer = totalTaxableIncome * taxRate;
    const kirchensteuer = churchTax ? lohnsteuer * 0.09 : 0;
    const socialInsurance = totalTaxableIncome * socialSecurityRate;
    
    const totalTaxesAndContributions = lohnsteuer + kirchensteuer + socialInsurance;
    
    const netSalary = totalTaxableIncome - totalTaxesAndContributions + totalTaxFreeIncome;

    return {
      grossSalary: bruttoGehalt,
      grundlohn,
      fullGrundlohn,
      leistungspraemie,
      totalShiftBonuses,
      totalWeekendBonuses,
      totalNightShiftBonuses,
      specialPayment,
      netSalary,
      taxes: lohnsteuer + kirchensteuer,
      socialInsurance,
      totalHours,
      weekendHours,
      nightShiftHours,
      shiftCounts,
      baseHourlyRate,
      taxableIncome: totalTaxableIncome,
      taxFreeIncome: totalTaxFreeIncome,
      bonusBreakdown,
      // Behalten für die Anzeige, aber mit Dummy-Werten
      breakdown: {
        lohnsteuer,
        kirchensteuer,
        socialInsurance,
      }
    };
  };

  const earnings = calculateMonthlyEarnings();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  // getBundeslandName, getShiftColor, monthNames bleiben unverändert...
  const getBundeslandName = (key: string) => {
    const bundeslaender: Record<string, string> = {
      'baden-wuerttemberg': 'Baden-Württemberg', 'bayern': 'Bayern', 'berlin': 'Berlin',
      'brandenburg': 'Brandenburg', 'bremen': 'Bremen', 'hamburg': 'Hamburg', 'hessen': 'Hessen',
      'mecklenburg-vorpommern': 'Mecklenburg-Vorpommern', 'niedersachsen': 'Niedersachsen',
      'nordrhein-westfalen': 'Nordrhein-Westfalen', 'rheinland-pfalz': 'Rheinland-Pfalz',
      'saarland': 'Saarland', 'sachsen': 'Sachsen', 'sachsen-anhalt': 'Sachsen-Anhalt',
      'schleswig-holstein': 'Schleswig-Holstein', 'thueringen': 'Thüringen'
    };
    return bundeslaender[key] || key;
  };

  const getShiftColor = (shiftType: string) => {
    switch (shiftType) {
      case 'frueh': return 'bg-shift-frueh text-white';
      case 'spaet': return 'bg-shift-spaet text-white';
      case 'nacht': return 'bg-shift-nacht text-white';
      case 'urlaub': return 'bg-shift-urlaub text-white';
      case 'frei': return 'bg-green-500 text-white';
      default: return 'bg-slate-200 text-slate-700';
    }
  };

  const monthNames = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];


  return (
    <Card className="p-6 shadow-2xl border-0 glass-card backdrop-blur-xl bg-white/95">
      <motion.div 
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center gap-3 mb-6"
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
          <Calculator className="w-4 h-4 text-white" />
        </div>
        <h3 className="text-lg font-bold text-slate-800">💰 Gehaltsrechner</h3>
      </motion.div>

      <div className="space-y-4">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-4 rounded-xl"
        >
          <h4 className="font-bold text-slate-800 text-lg mb-2 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h4>
          <p className="text-slate-600 text-sm font-bold">Gehaltszusammenfassung</p>
        </motion.div>

        <div className="space-y-3">
          {/* 1. GRUNDLOHN */}
          <motion.div 
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-blue-50 border-blue-200 border rounded-lg p-3"
          >
            <div className="flex justify-between items-center">
              <span className="font-bold text-blue-800">💰 Grundlohn</span>
              <span className="text-xl font-black text-blue-600">
                {formatCurrency(earnings.grundlohn)}
              </span>
            </div>
            <div className="text-xs text-slate-600 mt-1">
              {salarySettings.paymentType === 'monthly'
                ? `Monatsgehalt: ${formatCurrency(earnings.fullGrundlohn)}`
                : `${earnings.totalHours} Stunden à ${formatCurrency(earnings.baseHourlyRate)}`
              }
            </div>
          </motion.div>

          {/* 2. LEISTUNGSPRÄMIE */}
          {earnings.leistungspraemie > 0 && (
            <motion.div 
              initial={{ x: -10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="bg-green-50 border border-green-200 rounded-lg p-3"
            >
              <div className="flex justify-between items-center">
                <span className="font-bold text-green-800">🎯 Leistungsprämie</span>
                <span className="text-xl font-black text-green-600">
                  {formatCurrency(earnings.leistungspraemie)}
                </span>
              </div>
              <div className="text-xs text-green-600 mt-1">
                {salarySettings.leistungsentgeld?.percentage}% vom Grundlohn
              </div>
            </motion.div>
          )}

          {/* 3. BRUTTO GESAMT */}
          <motion.div 
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-r from-emerald-100 to-green-100 border-2 border-emerald-400 rounded-xl p-4 shadow-xl"
          >
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-3 text-xl font-black text-emerald-800">
                <Euro className="w-6 h-6" />
                Bruttoentgelt
              </span>
              <span className="text-3xl font-black text-emerald-700">
                {formatCurrency(earnings.grossSalary + earnings.specialPayment)}
              </span>
            </div>
            <div className="text-sm text-emerald-600 mt-2 font-bold">
              = Grundlohn {earnings.leistungspraemie > 0 ? '+ Prämie' : ''} {earnings.specialPayment > 0 ? '+ Sonderzahlung' : ''}
            </div>
          </motion.div>

          <Separator />

          {/* STEUERFREIE ZUSCHLÄGE */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <h5 className="font-bold text-amber-800 mb-3 text-lg">
              ➕ Steuerfreie Zuschläge
            </h5>
            {/* Breakdowns... */}
          </div>

          {/* Net Calculation */}
          {salarySettings.showNetCalculation && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-3"
            >
              <Separator />
              <div className="bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-lg">
                <strong>Haftungsausschluss:</strong> Die Netto-Berechnung ist eine grobe Schätzung und kann von Ihrer tatsächlichen Gehaltsabrechnung abweichen. Sie dient nur zu Orientierungszwecken.
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm p-2 rounded-lg">
                  <span className="text-slate-700 font-bold">- Steuern</span>
                  <span className="text-red-600 font-bold">
                    -{formatCurrency(earnings.taxes)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm p-2 rounded-lg">
                  <span className="text-slate-700 font-bold">- Sozialversicherung</span>
                  <span className="text-orange-600 font-bold">
                    -{formatCurrency(earnings.socialInsurance)}
                  </span>
                </div>
              </div>

              <Separator />

              <motion.div 
                initial={{ x: -10, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-gradient-to-r from-blue-100 to-indigo-100 border-2 border-blue-400 rounded-xl p-4 shadow-xl"
              >
                <div className="flex justify-between items-center">
                  <span className="font-black text-blue-800 text-xl">🏁 NETTOGEHALT (ca.)</span>
                  <span className="text-3xl font-black text-blue-700">
                    {formatCurrency(earnings.netSalary)}
                  </span>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Arbeitszeit Übersicht */}
          <Separator />
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
            <h6 className="font-bold text-slate-700 mb-3 text-sm">
              ⏰ Arbeitszeit-Übersicht
            </h6>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-bold">Arbeitsstunden gesamt:</span>
                <span className="font-black">{earnings.totalHours}h</span>
              </div>
              {earnings.weekendHours > 0 && (
                <div className="flex justify-between">
                  <span className="font-bold">davon Wochenende:</span>
                  <span className="font-black text-blue-600">{earnings.weekendHours}h</span>
                </div>
              )}
              {earnings.nightShiftHours > 0 && (
                <div className="flex justify-between">
                  <span className="font-bold">davon Nachtzeit:</span>
                  <span className="font-black text-indigo-600">{earnings.nightShiftHours}h</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="font-bold">Stundenlohn (Basis):</span>
                <span className="font-black">{formatCurrency(earnings.baseHourlyRate)}/h</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}