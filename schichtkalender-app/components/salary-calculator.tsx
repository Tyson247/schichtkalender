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

    console.log('🔍 FEHLZEITEN-DEBUG - Monthly shifts found:', monthlyShifts.length);

    // FEHLZEITEN-BERECHNUNG: Alle Arbeitstage (Mo-Fr) im Monat ermitteln
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    let totalWorkDaysInMonth = 0;
    let workedDays = 0;
    
    // Alle Tage im Monat durchgehen - nur Mo-Fr zählen als Arbeitstage
    for (let day = 1; day <= daysInMonth; day++) {
      const checkDate = new Date(year, month, day, 12, 0, 0);
      const jsDay = checkDate.getDay(); // 0=So, 1=Mo, 2=Di, 3=Mi, 4=Do, 5=Fr, 6=Sa
      
      // KORREKTE KONVERTIERUNG: Mo-Fr sind Arbeitstage (1-5 in JavaScript)
      if (jsDay >= 1 && jsDay <= 5) {
        totalWorkDaysInMonth++;
        
        // Prüfen ob für diesen Tag eine Schicht eingetragen ist
        const dateStr = checkDate.toISOString().split('T')[0];
        const hasShift = monthlyShifts.some(shift => shift.date === dateStr && shift.type && shift.type !== 'urlaub');
        const hasVacation = monthlyShifts.some(shift => shift.date === dateStr && shift.type === 'urlaub');
        
        if (hasShift || hasVacation) {
          workedDays++;
        }
      }
    }

    // DETAILLIERTE FEHLZEITEN-ANALYSE
    const missedDates: string[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const checkDate = new Date(year, month, day, 12, 0, 0);
      const jsDay = checkDate.getDay(); 
      
      if (jsDay >= 1 && jsDay <= 5) { // Mo-Fr
        const dateStr = checkDate.toISOString().split('T')[0];
        const hasShift = monthlyShifts.some(shift => shift.date === dateStr && shift.type && shift.type !== 'urlaub' && shift.type !== 'frei');
        const hasVacation = monthlyShifts.some(shift => shift.date === dateStr && shift.type === 'urlaub');
        
        if (!hasShift && !hasVacation) {
          const dayNames = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
          missedDates.push(`${dateStr} (${dayNames[jsDay]})`);
        }
      }
    }

    console.log('📊 ARBEITSTAGE-ANALYSE:', {
      totalWorkDaysInMonth,
      workedDays,
      missedDays: totalWorkDaysInMonth - workedDays,
      missedDates
    });

    // EINFACHE LÖSUNG: Wenn fast alle Tage gearbeitet (≥95%), dann 100% Grundlohn
    const fullGrundlohn = salarySettings.baseWage; 
    const rawAttendanceRate = totalWorkDaysInMonth > 0 ? workedDays / totalWorkDaysInMonth : 0;
    
    // Bei ≥95% Anwesenheit = VOLLGEHALT (berücksichtigt Feiertage/kleine Abweichungen)
    const attendanceRate = rawAttendanceRate >= 0.95 ? 1 : rawAttendanceRate;
    const grundlohn = fullGrundlohn * attendanceRate;
    
    console.log('💰 GRUNDLOHN-BERECHNUNG:', {
      fullGrundlohn,
      attendanceRate: `${(attendanceRate * 100).toFixed(1)}%`,
      grundlohn,
      reduction: fullGrundlohn - grundlohn
    });
    
    // Leistungsprämie: Prozentsatz vom ANGEPASSTEN Grundlohn
    let leistungspraemie = 0;
    if (salarySettings.leistungsentgeld?.enabled) {
      leistungspraemie = grundlohn * (salarySettings.leistungsentgeld.percentage / 100);
    }
    
    // BRUTTO = angepasster Grundlohn + Leistungsprämie (STEUERPFLICHTIG)
    const bruttoGehalt = grundlohn + leistungspraemie;
    
    // Sonderzahlungen (vom VOLLEN Grundlohn berechnet) - STEUERPFLICHTIG
    let specialPayment = 0;
    const currentMonth = currentDate.getMonth() + 1;
    
    if (salarySettings.specialPayments.weihnachtsgeld.enabled && 
        salarySettings.specialPayments.weihnachtsgeld.month === currentMonth) {
      specialPayment += fullGrundlohn * (salarySettings.specialPayments.weihnachtsgeld.percentage / 100);
    }
    
    if (salarySettings.specialPayments.urlaubsgeld.enabled && 
        salarySettings.specialPayments.urlaubsgeld.month === currentMonth) {
      specialPayment += fullGrundlohn * (salarySettings.specialPayments.urlaubsgeld.percentage / 100);
    }

    // STEUERPFLICHTIGES EINKOMMEN = Brutto + Sonderzahlungen
    const totalTaxableIncome = bruttoGehalt + specialPayment;

    // Zuschläge berechnen (STEUERFREI - nur für Netto!)
    let totalShiftBonuses = 0;
    let totalWeekendBonuses = 0;
    let totalNightShiftBonuses = 0;
    let totalHours = 0;
    let weekendHours = 0;
    let nightShiftHours = 0;
    
    const shiftCounts = {
      frueh: 0,
      spaet: 0,
      nacht: 0,
      urlaub: 0
    };

    const bonusBreakdown = {
      fruehBonus: 0,
      spaetBonus: 0,
      nachtBonus: 0,
      urlaubBonus: 0,
      saturdayBonus: 0,
      sundayBonus: 0,
      nightShiftBonus: 0
    };

    // Stundenlohn für Zuschlagsberechnung (vom VOLLEN Grundlohn)
    const baseHourlyRate = salarySettings.paymentType === 'monthly' 
      ? (fullGrundlohn * 3) / (13 * (salarySettings.monthlyHours / 4))
      : salarySettings.baseWage;

    monthlyShifts.forEach(shift => {
      if (shift.type && shift.hours) {
        const hours = shift.hours;
        totalHours += hours;
        shiftCounts[shift.type as keyof typeof shiftCounts]++;

        const shiftDate = new Date(shift.date + 'T12:00:00');
        const jsDay = shiftDate.getDay(); // 0=So, 1=Mo, 2=Di, 3=Mi, 4=Do, 5=Fr, 6=Sa
        
        // STANDARD WOCHENEND-DEFINITION: Samstag + Sonntag für Zuschläge
        const isWeekend = jsDay === 0 || jsDay === 6; // DIREKT: So=0 oder Sa=6
        
        const dayNames = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
        const germanDayNames = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

        const basicWage = baseHourlyRate * hours;

        // Schichtzuschlag berechnen
        const shiftBonus = salarySettings.shiftBonuses[shift.type] || 0;
        const shiftBonusAmount = basicWage * (shiftBonus / 100);
        
        // 🌙 NACHTSCHICHTZUSCHLAG basierend auf Uhrzeiten (20:00-06:00)
        let nightShiftBonusAmount = 0;
        let nightHours = 0;
        
        if (salarySettings.nightShiftBonus?.enabled && shift.type !== 'urlaub' && shift.type !== 'frei') {
          const shiftTimes = {
            frueh: { start: "06:00", end: "14:00" },
            spaet: { start: "14:00", end: "22:00" },
            nacht: { start: "22:00", end: "06:00" }
          };
          
          const shiftSchedule = shiftTimes[shift.type as keyof typeof shiftTimes];
          if (shiftSchedule) {
            // Nachtzeit überschneidung berechnen (20:00-06:00)
            const nightStart = 20; // 20:00
            const nightEnd = 6;    // 06:00 (nächster Tag)
            
            let shiftStart = parseInt(shiftSchedule.start.split(':')[0]);
            let shiftEnd = parseInt(shiftSchedule.end.split(':')[0]);
            
            // Handle overnight shifts (like Nachtschicht 22:00-06:00)
            if (shiftEnd < shiftStart) {
              shiftEnd += 24;
            }
            
            // Calculate night shift overlap
            if (shift.type === 'spaet') {
              // Spätschicht: 14:00-22:00 → Nachtzeit: 20:00-22:00 = 2h
              nightHours = 2;
            } else if (shift.type === 'nacht') {
              // Nachtschicht: 22:00-06:00 → Nachtzeit: 22:00-06:00 = 8h
              nightHours = 8;
            } else {
              // Frühschicht: 06:00-14:00 → Keine Nachtzeit
              nightHours = 0;
            }
            
            if (nightHours > 0) {
              const nightHourlyRate = baseHourlyRate;
              const nightBonus = salarySettings.nightShiftBonus.percentage / 100;
              nightShiftBonusAmount = nightHourlyRate * nightHours * nightBonus;
              nightShiftHours += nightHours;
              totalNightShiftBonuses += nightShiftBonusAmount;
              bonusBreakdown.nightShiftBonus += nightShiftBonusAmount;
              
              console.log(`🌙 NACHTSCHICHT: ${shift.date} | ${shift.type} | ${nightHours}h Nachtzeit | €${nightShiftBonusAmount.toFixed(2)}`);
            }
          }
        }
        
        // Wochenendzuschlag NUR wenn Schicht AM WOCHENENDE und nicht Urlaub oder frei
        let weekendBonusAmount = 0;
        if (isWeekend && shift.type !== 'urlaub' && shift.type !== 'frei') {
          weekendHours += hours;
          const weekendBonus = jsDay === 0 // Sonntag = 0 in JavaScript
            ? salarySettings.weekendBonuses.sunday 
            : salarySettings.weekendBonuses.saturday; // Samstag = 6 in JavaScript
          
          if (weekendBonus > 0) {
            weekendBonusAmount = basicWage * (weekendBonus / 100);
            
            if (jsDay === 0) { // Sonntag
              bonusBreakdown.sundayBonus += weekendBonusAmount;
            } else { // Samstag
              bonusBreakdown.saturdayBonus += weekendBonusAmount;
            }
            totalWeekendBonuses += weekendBonusAmount;
          }
        }

        // Schichtzuschläge tracken
        if (shift.type === 'frueh') {
          bonusBreakdown.fruehBonus += shiftBonusAmount;
        } else if (shift.type === 'spaet') {
          bonusBreakdown.spaetBonus += shiftBonusAmount;
        } else if (shift.type === 'nacht') {
          bonusBreakdown.nachtBonus += shiftBonusAmount;
        } else if (shift.type === 'urlaub') {
          const vacationBonus = salarySettings.shiftBonuses.frueh || 0;
          const vacationBonusAmount = basicWage * (vacationBonus / 100);
          bonusBreakdown.urlaubBonus += vacationBonusAmount;
          totalShiftBonuses += vacationBonusAmount;
          
          console.log(`🏖️ URLAUB: ${shift.date} = ${dayNames[jsDay]} | KEIN Wochenendzuschlag`);
          return; // Urlaub bekommt KEINE Wochenendzuschläge
        } else if (shift.type === 'frei') {
          console.log(`🏠 FREI: ${shift.date} = ${dayNames[jsDay]} | Persönlicher freier Tag - kein Gehalt, keine Zuschläge`);
          return; // Freie Tage bekommen KEIN Gehalt und KEINE Zuschläge
        }

        totalShiftBonuses += shiftBonusAmount;

        console.log(`📅 KORREKT: ${shift.date} | ${dayNames[jsDay]} | jsDay=${jsDay} | isWeekend=${isWeekend} | WE-Zuschlag=€${weekendBonusAmount.toFixed(2)}`);
      }
    });

    // Alle steuerfreien Zuschläge
    const totalTaxFreeIncome = totalShiftBonuses + totalWeekendBonuses + totalNightShiftBonuses;

    // Deutsche Steuerberechnung 2024 - korrekt monatlich!
    const { taxClass, churchTax, solidarityTax, hasChildren } = salarySettings.taxSettings;
    
    const yearlyTaxableIncome = totalTaxableIncome * 12;
    const grundfreibetrag = 11604; // €/Jahr 2024
    
    let yearlyTax = 0;
    
    if (yearlyTaxableIncome <= grundfreibetrag) {
      yearlyTax = 0;
    } else if (yearlyTaxableIncome <= 17005) {
      const taxableAboveExemption = yearlyTaxableIncome - grundfreibetrag;
      const progressionZone = 17005 - grundfreibetrag;
      const taxRate = 0.14 + (taxableAboveExemption / progressionZone) * 0.10;
      yearlyTax = taxableAboveExemption * taxRate;
    } else if (yearlyTaxableIncome <= 66760) {
      const baseAmount = 17005 - grundfreibetrag;
      const baseTax = baseAmount * 0.24;
      const additionalAmount = yearlyTaxableIncome - 17005;
      const additionalTaxRate = 0.24 + (additionalAmount / (66760 - 17005)) * 0.18;
      yearlyTax = baseTax + (additionalAmount * additionalTaxRate);
    } else if (yearlyTaxableIncome <= 277826) {
      const zone1 = (17005 - grundfreibetrag) * 0.19;
      const zone2 = (66760 - 17005) * 0.33;
      const zone3 = (yearlyTaxableIncome - 66760) * 0.42;
      yearlyTax = zone1 + zone2 + zone3;
    } else {
      const zone1 = (17005 - grundfreibetrag) * 0.19;
      const zone2 = (66760 - 17005) * 0.33;
      const zone3 = (277826 - 66760) * 0.42;
      const zone4 = (yearlyTaxableIncome - 277826) * 0.45;
      yearlyTax = zone1 + zone2 + zone3 + zone4;
    }

    // Steuerklassen-Anpassungen
    let taxClassMultiplier = 1;
    switch (taxClass) {
      case 1: taxClassMultiplier = 1; break;
      case 2: taxClassMultiplier = 0.85; break;
      case 3: taxClassMultiplier = 0.6; break;
      case 4: taxClassMultiplier = 1; break;
      case 5: taxClassMultiplier = 1.4; break;
      case 6: taxClassMultiplier = 1.3; break;
    }
    
    yearlyTax *= taxClassMultiplier;
    const lohnsteuer = yearlyTax / 12;

    // Sozialversicherung 2024
    const beitragsbemessungsgrenze_kv_pv = 5175;
    const ostBundeslaender = ['brandenburg', 'mecklenburg-vorpommern', 'sachsen', 'sachsen-anhalt', 'thueringen', 'berlin-ost'];
    const isOstBundesland = ostBundeslaender.includes(salarySettings.taxSettings.bundesland);
    const beitragsbemessungsgrenze_rv_av = isOstBundesland ? 7450 : 7550;
    
    const taxableForKVPV = Math.min(totalTaxableIncome, beitragsbemessungsgrenze_kv_pv);
    const taxableForRVAV = Math.min(totalTaxableIncome, beitragsbemessungsgrenze_rv_av);
    
    const krankenversicherung = taxableForKVPV * 0.073;
    const zusatzbeitrag = taxableForKVPV * 0.008;
    const pflegeversicherung = taxableForKVPV * (hasChildren ? 0.017 : 0.020);
    const rentenversicherung = taxableForRVAV * 0.093;
    const arbeitslosenversicherung = taxableForRVAV * 0.013;
    
    const socialInsurance = krankenversicherung + zusatzbeitrag + pflegeversicherung + rentenversicherung + arbeitslosenversicherung;
    
    // Kirchensteuer
    let kirchensteuer = 0;
    if (churchTax) {
      const kirchensteuerSatz = (salarySettings.taxSettings.bundesland === 'bayern' || salarySettings.taxSettings.bundesland === 'baden-wuerttemberg') ? 0.08 : 0.09;
      kirchensteuer = lohnsteuer * kirchensteuerSatz;
    }
    
    // Solidaritätszuschlag
    let soli = 0;
    if (solidarityTax && yearlyTaxableIncome > 109000) {
      soli = lohnsteuer * 0.055;
    }
    
    const totalTaxes = lohnsteuer + kirchensteuer + soli;
    
    // NETTO = Brutto - Steuern/Sozialversicherung + steuerfreie Zuschläge
    const netSalary = bruttoGehalt - totalTaxes - socialInsurance + totalTaxFreeIncome;

    console.log('🆕 KORREKTE BERECHNUNG 2025:', { 
      fullGrundlohn,
      grundlohn,
      attendanceRate: `${(attendanceRate * 100).toFixed(1)}%`,
      totalWorkDaysInMonth,
      workedDays,
      leistungspraemie,
      bruttoGehalt,
      specialPayment,
      totalTaxableIncome,
      totalTaxFreeIncome,
      lohnsteuer,
      socialInsurance,
      netSalary,
      totalHours,
      weekendHours,
      baseHourlyRate 
    });

    return {
      grossSalary: bruttoGehalt, // Angepasster Grundlohn + Leistungsprämie
      grundlohn, // Angepasster Grundlohn (proportional zu Arbeitstagen)
      fullGrundlohn, // Vollgehalt zur Anzeige
      attendanceInfo: {
        totalWorkDays: totalWorkDaysInMonth,
        workedDays,
        missedDays: totalWorkDaysInMonth - workedDays,
        attendanceRate: attendanceRate * 100
      },
      leistungspraemie, // Leistungsprämie separat
      totalShiftBonuses,
      totalWeekendBonuses,
      totalNightShiftBonuses,
      totalNightShiftBonuses,
      specialPayment,
      netSalary,
      taxes: totalTaxes,
      socialInsurance,
      totalHours,
      weekendHours,
      shiftCounts,
      baseHourlyRate,
      taxableIncome: totalTaxableIncome,
      taxFreeIncome: totalTaxFreeIncome,
      bonusBreakdown,
      breakdown: {
        krankenversicherung,
        zusatzbeitrag,
        pflegeversicherung,
        rentenversicherung,
        arbeitslosenversicherung,
        kirchensteuer,
        soli,
        lohnsteuer,
        beitragsbemessungsgrenze_kv_pv,
        beitragsbemessungsgrenze_rv_av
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

  const getBundeslandName = (key: string) => {
    const bundeslaender: Record<string, string> = {
      'baden-wuerttemberg': 'Baden-Württemberg',
      'bayern': 'Bayern',
      'berlin': 'Berlin',
      'brandenburg': 'Brandenburg', 
      'bremen': 'Bremen',
      'hamburg': 'Hamburg',
      'hessen': 'Hessen',
      'mecklenburg-vorpommern': 'Mecklenburg-Vorpommern',
      'niedersachsen': 'Niedersachsen',
      'nordrhein-westfalen': 'Nordrhein-Westfalen',
      'rheinland-pfalz': 'Rheinland-Pfalz',
      'saarland': 'Saarland',
      'sachsen': 'Sachsen',
      'sachsen-anhalt': 'Sachsen-Anhalt',
      'schleswig-holstein': 'Schleswig-Holstein',
      'thueringen': 'Thüringen'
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
        <h3 className="text-lg font-bold text-slate-800">💰 Gehaltsrechner 2025</h3>
      </motion.div>

      <div className="space-y-4">
        {/* Current Month */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-4 rounded-xl"
        >
          <h4 className="font-bold text-slate-800 text-lg mb-2 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h4>
          <p className="text-slate-600 text-sm font-bold">Arbeitszeit & Gehaltszusammenfassung</p>
        </motion.div>

        {/* NEUE STRUKTUR WIE GEWÜNSCHT */}
        <div className="space-y-3">
          {/* 1. GRUNDLOHN (PROPORTIONAL) */}
          <motion.div 
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className={`${earnings.attendanceInfo?.attendanceRate < 100 ? 'bg-orange-50 border-orange-200' : 'bg-blue-50 border-blue-200'} border rounded-lg p-3`}
          >
            <div className="flex justify-between items-center">
              <span className="font-bold text-blue-800">💰 Grundlohn</span>
              <span className="text-xl font-black text-blue-600">
                {formatCurrency(earnings.grundlohn)}
              </span>
            </div>
            {earnings.attendanceInfo && earnings.attendanceInfo.attendanceRate < 100 ? (
              <div className="text-xs space-y-1 mt-2">
                <div className="text-orange-600 font-bold">
                  ⚠️ Gekürzt wegen Fehlzeiten:
                </div>
                <div className="text-slate-600">
                  • Arbeitstage im Monat: {earnings.attendanceInfo.totalWorkDays}
                </div>
                <div className="text-slate-600">
                  • Gearbeitet: {earnings.attendanceInfo.workedDays} ({earnings.attendanceInfo.attendanceRate.toFixed(1)}%)
                </div>
                <div className="text-red-600 font-bold">
                  • Fehlzeiten: {earnings.attendanceInfo.missedDays} Tage
                </div>
                <div className="text-slate-500 text-xs">
                  Vollgehalt: {formatCurrency(earnings.fullGrundlohn)}
                </div>
              </div>
            ) : earnings.attendanceInfo && earnings.attendanceInfo.attendanceRate === 100 ? (
              <div className="text-xs text-blue-600 mt-1 font-bold">
                Volle Anwesenheit - volles Gehalt ({earnings.attendanceInfo.workedDays}/{earnings.attendanceInfo.totalWorkDays} Tage)
              </div>
            ) : (
              <div className="text-xs text-gray-600 mt-1 font-bold">
                Keine Schichten eingetragen - kein Grundlohn
              </div>
            )}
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

          {/* 3. BRUTTO GESAMT (steuerpflichtig) */}
          <motion.div 
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-r from-emerald-100 to-green-100 border-2 border-emerald-400 rounded-xl p-4 shadow-xl"
          >
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-3 text-xl font-black text-emerald-800">
                <Euro className="w-6 h-6" />
                Bruttoentgelt (steuerpflichtig)
              </span>
              <span className="text-3xl font-black text-emerald-700">
                {formatCurrency(earnings.grossSalary + earnings.specialPayment)}
              </span>
            </div>
            <div className="text-sm text-emerald-600 mt-2 font-bold">
              = Grundlohn {earnings.leistungspraemie > 0 ? '+ Leistungsprämie' : ''} {earnings.specialPayment > 0 ? '+ Sonderzahlung' : ''}
            </div>
          </motion.div>

          <Separator />

          {/* STEUERFREIE ZUSCHLÄGE (nur für Netto) */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <h5 className="font-bold text-amber-800 mb-3 text-lg">
              🚫 Steuerfreie Zuschläge (nur für Netto)
            </h5>
            
            {/* Schichtzuschläge */}
            {earnings.totalShiftBonuses > 0 && (
              <div className="mb-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-amber-700">Schichtzuschläge</span>
                  <span className="text-lg font-black text-amber-600">
                    {formatCurrency(earnings.totalShiftBonuses)}
                  </span>
                </div>
                <div className="text-xs text-amber-600 space-y-1 ml-4">
                  {earnings.bonusBreakdown.fruehBonus > 0 && (
                    <div className="flex justify-between">
                      <span>• Frühschicht:</span>
                      <span className="font-bold">{formatCurrency(earnings.bonusBreakdown.fruehBonus)}</span>
                    </div>
                  )}
                  {earnings.bonusBreakdown.spaetBonus > 0 && (
                    <div className="flex justify-between">
                      <span>• Spätschicht:</span>
                      <span className="font-bold">{formatCurrency(earnings.bonusBreakdown.spaetBonus)}</span>
                    </div>
                  )}
                  {earnings.bonusBreakdown.nachtBonus > 0 && (
                    <div className="flex justify-between">
                      <span>• Nachtschicht:</span>
                      <span className="font-bold">{formatCurrency(earnings.bonusBreakdown.nachtBonus)}</span>
                    </div>
                  )}
                  {earnings.bonusBreakdown.urlaubBonus > 0 && (
                    <div className="flex justify-between">
                      <span>• Urlaub:</span>
                      <span className="font-bold">{formatCurrency(earnings.bonusBreakdown.urlaubBonus)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Nachtschichtzuschläge */}
            {earnings.totalNightShiftBonuses > 0 && (
              <div className="mb-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-indigo-700">🌙 Nachtschichtzuschläge (20:00-06:00)</span>
                  <span className="text-lg font-black text-indigo-600">
                    {formatCurrency(earnings.totalNightShiftBonuses)}
                  </span>
                </div>
                <div className="text-xs text-indigo-600 space-y-1 ml-4">
                  <div className="flex justify-between">
                    <span>• Nachtzeit-Stunden:</span>
                    <span className="font-bold">{earnings.nightShiftHours}h</span>
                  </div>
                  <div className="flex justify-between">
                    <span>• Zuschlag gesamt:</span>
                    <span className="font-bold">{formatCurrency(earnings.bonusBreakdown.nightShiftBonus)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Wochenendzuschläge */}
            {earnings.totalWeekendBonuses > 0 && (
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-purple-700">Wochenendzuschläge</span>
                  <span className="text-lg font-black text-purple-600">
                    {formatCurrency(earnings.totalWeekendBonuses)}
                  </span>
                </div>
                <div className="text-xs text-purple-600 space-y-1 ml-4">
                  {earnings.bonusBreakdown.saturdayBonus > 0 && (
                    <div className="flex justify-between">
                      <span>• Samstag:</span>
                      <span className="font-bold">{formatCurrency(earnings.bonusBreakdown.saturdayBonus)}</span>
                    </div>
                  )}
                  {earnings.bonusBreakdown.sundayBonus > 0 && (
                    <div className="flex justify-between">
                      <span>• Sonntag:</span>
                      <span className="font-bold">{formatCurrency(earnings.bonusBreakdown.sundayBonus)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(earnings.totalShiftBonuses === 0 && earnings.totalWeekendBonuses === 0 && earnings.totalNightShiftBonuses === 0) && (
              <div className="text-amber-600 text-center font-bold">
                Keine Zuschläge für diesen Monat
              </div>
            )}
          </div>

          {/* Net Calculation */}
          {salarySettings.showNetCalculation && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-3"
            >
              <Separator />
              
              <div className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                Netto-Berechnung
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm bg-red-50 border border-red-200 p-2 rounded-lg">
                  <span className="text-slate-700 font-bold">- Lohnsteuer</span>
                  <span className="text-red-600 font-bold">
                    -{formatCurrency(earnings.breakdown.lohnsteuer)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-sm bg-orange-50 border border-orange-200 p-2 rounded-lg">
                  <span className="text-slate-700 font-bold">- Krankenversicherung</span>
                  <span className="text-orange-600 font-bold">
                    -{formatCurrency(earnings.breakdown.krankenversicherung)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-sm bg-orange-50 border border-orange-200 p-2 rounded-lg">
                  <span className="text-slate-700 font-bold">- Rentenversicherung</span>
                  <span className="text-orange-600 font-bold">
                    -{formatCurrency(earnings.breakdown.rentenversicherung)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-sm bg-orange-50 border border-orange-200 p-2 rounded-lg">
                  <span className="text-slate-700 font-bold">- Sozialversicherung gesamt</span>
                  <span className="text-orange-600 font-bold">
                    -{formatCurrency(earnings.socialInsurance)}
                  </span>
                </div>
              </div>

              <Separator />

              {/* NETTO FINAL */}
              <motion.div 
                initial={{ x: -10, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-gradient-to-r from-blue-100 to-indigo-100 border-2 border-blue-400 rounded-xl p-4 shadow-xl"
              >
                <div className="flex justify-between items-center">
                  <span className="font-black text-blue-800 text-xl">💰 NETTOGEHALT</span>
                  <span className="text-3xl font-black text-blue-700">
                    {formatCurrency(earnings.netSalary + earnings.specialPayment)}
                  </span>
                </div>
                <div className="text-sm text-blue-600 mt-2 font-bold">
                  = Brutto - Steuern/SV + steuerfreie Zuschläge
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
                <span className="font-bold">Stundenlohn:</span>
                <span className="font-black">{formatCurrency(earnings.baseHourlyRate)}/h</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}