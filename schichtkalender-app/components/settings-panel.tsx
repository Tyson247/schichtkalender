"use client"

import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { X, Euro, Settings, Percent } from 'lucide-react';
import { SalarySettings } from '@/types/shift';

interface SettingsPanelProps {
  settings: SalarySettings;
  onSettingsChange: (settings: SalarySettings) => void;
  onClose: () => void;
}

export function SettingsPanel({ settings, onSettingsChange, onClose }: SettingsPanelProps) {
  console.log('SettingsPanel rendered with settings:', settings);

  const updateSettings = (updates: Partial<SalarySettings>) => {
    const newSettings = { ...settings, ...updates };
    console.log('Updating settings:', newSettings);
    onSettingsChange(newSettings);
  };

  const updateShiftBonuses = (shiftType: keyof SalarySettings['shiftBonuses'], value: number) => {
    updateSettings({
      shiftBonuses: {
        ...settings.shiftBonuses,
        [shiftType]: value
      }
    });
  };

  const updateWeekendBonuses = (weekendType: keyof SalarySettings['weekendBonuses'], value: number) => {
    updateSettings({
      weekendBonuses: {
        ...settings.weekendBonuses,
        [weekendType]: value
      }
    });
  };

  const updateTaxSettings = (updates: Partial<SalarySettings['taxSettings']>) => {
    updateSettings({
      taxSettings: {
        ...settings.taxSettings,
        ...updates
      }
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="p-6 bg-white border border-slate-200 shadow-2xl">
          <div className="flex justify-between items-center mb-6">
            <motion.div 
              initial={{ x: -10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="flex items-center gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                <Settings className="w-4 h-4 text-white" />
              </div>
              <h2 className="text-xl font-bold text-slate-800">⚙️ Einstellungen</h2>
            </motion.div>
            <Button variant="ghost" size="sm" onClick={onClose} className="text-slate-600 hover:text-slate-800 hover:bg-slate-100">
              <X className="w-4 h-4" />
            </Button>
          </div>

          <div className="space-y-6">
            {/* Base Wage Settings */}
            <div>
              <h3 className="text-lg font-medium text-slate-200 mb-4 flex items-center gap-2">
                <Euro className="w-4 h-4" />
                Grundgehalt
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="paymentType" className="text-slate-300">Abrechnungsart</Label>
                  <Select
                    value={settings.paymentType}
                    onValueChange={(value) => {
                      const newSettings = { 
                        paymentType: value as 'hourly' | 'monthly',
                        baseWage: value === 'monthly' ? 3150 : 18.18 // Beispielwerte
                      };
                      updateSettings(newSettings);
                    }}
                  >
                    <SelectTrigger className="bg-white/10 border-white/20 text-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hourly">Stundenlohn (Beispiel: 18,18€/h)</SelectItem>
                      <SelectItem value="monthly">Monatsgehalt (Beispiel: 3.150€)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="baseWage" className="text-slate-300">
                    {settings.paymentType === 'hourly' ? 'Stundenlohn (€)' : 'Monatsgehalt (€)'}
                  </Label>
                  <Input
                    id="baseWage"
                    type="number"
                    step="0.10"
                    value={settings.baseWage}
                    onChange={(e) => updateSettings({ baseWage: parseFloat(e.target.value) || 0 })}
                    className="text-right bg-white/10 border-white/20 text-slate-200"
                    placeholder={settings.paymentType === 'hourly' ? '18,18' : '3150'}
                  />
                  <div className="text-xs text-slate-400 mt-1">
                    {settings.paymentType === 'hourly' 
                      ? 'Beispiel: 18,18€/h entspricht ca. 3.150€/Monat bei 40h/Woche'
                      : 'Beispiel: 3.150€/Monat entspricht 18,18€/h bei 40h/Woche'
                    }
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Shift Bonuses */}
            <div>
              <h3 className="text-lg font-medium text-slate-200 mb-4 flex items-center gap-2">
                <Percent className="w-4 h-4" />
                Schichtzuschläge (steuerfrei)
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fruehBonus" className="text-slate-300">Frühschicht (%)</Label>
                  <Input
                    id="fruehBonus"
                    type="number"
                    step="1"
                    value={settings.shiftBonuses.frueh}
                    onChange={(e) => updateShiftBonuses('frueh', parseInt(e.target.value) || 0)}
                    className="text-right bg-white/10 border-white/20 text-slate-200"
                  />
                </div>

                <div>
                  <Label htmlFor="spaetBonus" className="text-slate-300">Spätschicht (%)</Label>
                  <Input
                    id="spaetBonus"
                    type="number"
                    step="1"
                    value={settings.shiftBonuses.spaet}
                    onChange={(e) => updateShiftBonuses('spaet', parseInt(e.target.value) || 0)}
                    className="text-right bg-white/10 border-white/20 text-slate-200"
                  />
                </div>

                <div>
                  <Label htmlFor="nachtBonus" className="text-slate-300">Nachtschicht (%)</Label>
                  <Input
                    id="nachtBonus"
                    type="number"
                    step="1"
                    value={settings.shiftBonuses.nacht}
                    onChange={(e) => updateShiftBonuses('nacht', parseInt(e.target.value) || 0)}
                    className="text-right bg-white/10 border-white/20 text-slate-200"
                  />
                </div>

                <div>
                  <Label htmlFor="urlaubBonus" className="text-slate-300">Urlaub (%)</Label>
                  <Input
                    id="urlaubBonus"
                    type="number"
                    step="1"
                    value={settings.shiftBonuses.urlaub}
                    onChange={(e) => updateShiftBonuses('urlaub', parseInt(e.target.value) || 0)}
                    className="text-right bg-white/10 border-white/20 text-slate-400"
                    disabled
                  />
                  <p className="text-xs text-slate-400 mt-1">
                    Urlaub wird automatisch als Frühschicht berechnet
                  </p>
                </div>
              </div>
            </div>

            <Separator className="border-white/30" />

            {/* Night Shift Bonus */}
            <div>
              <h3 className="text-lg font-medium text-slate-200 mb-4 flex items-center gap-2">
                🌙 Nachtschichtzuschlag (20:00-06:00 Uhr)
              </h3>
              
              <div className="bg-slate-900/30 border border-slate-700 p-4 rounded-xl">
                <div className="flex items-center justify-between mb-4">
                  <Label className="text-slate-300 font-bold">Nachtschichtzuschlag aktivieren</Label>
                  <Switch
                    checked={settings.nightShiftBonus?.enabled || false}
                    onCheckedChange={(checked) => updateSettings({
                      nightShiftBonus: {
                        enabled: checked,
                        percentage: settings.nightShiftBonus?.percentage || 25,
                        startTime: settings.nightShiftBonus?.startTime || "20:00",
                        endTime: settings.nightShiftBonus?.endTime || "06:00"
                      }
                    })}
                  />
                </div>
                
                {settings.nightShiftBonus?.enabled && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="nightShiftPercentage" className="text-slate-300">Zuschlag (%)</Label>
                      <Input
                        id="nightShiftPercentage"
                        type="number"
                        step="1"
                        value={settings.nightShiftBonus?.percentage || 25}
                        onChange={(e) => updateSettings({
                          nightShiftBonus: {
                            ...settings.nightShiftBonus,
                            enabled: true,
                            percentage: parseInt(e.target.value) || 0
                          }
                        })}
                        className="text-right bg-white/10 border-white/20 text-slate-200"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="nightStartTime" className="text-slate-300">Beginn</Label>
                      <Input
                        id="nightStartTime"
                        type="time"
                        value={settings.nightShiftBonus?.startTime || "20:00"}
                        onChange={(e) => updateSettings({
                          nightShiftBonus: {
                            ...settings.nightShiftBonus,
                            enabled: true,
                            startTime: e.target.value
                          }
                        })}
                        className="text-center bg-white/10 border-white/20 text-slate-200"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="nightEndTime" className="text-slate-300">Ende</Label>
                      <Input
                        id="nightEndTime"
                        type="time"
                        value={settings.nightShiftBonus?.endTime || "06:00"}
                        onChange={(e) => updateSettings({
                          nightShiftBonus: {
                            ...settings.nightShiftBonus,
                            enabled: true,
                            endTime: e.target.value
                          }
                        })}
                        className="text-center bg-white/10 border-white/20 text-slate-200"
                      />
                    </div>
                  </div>
                )}
                
                <div className="mt-4 glass-card border-blue-500/20 p-3 rounded-lg">
                  <p className="text-sm text-blue-300">
                    <strong>🌙 Beispiel:</strong> Spätschicht (14:00-22:00) erhält 2h Nachtschichtzuschlag (20:00-22:00). 
                    Nachtschicht (22:00-06:00) erhält 8h Nachtschichtzuschlag (22:00-06:00).
                  </p>
                </div>
              </div>
            </div>

            <Separator className="border-white/30" />

            {/* Weekend Bonuses */}
            <div>
              <h3 className="text-lg font-medium text-slate-200 mb-4 flex items-center gap-2">
                <Percent className="w-4 h-4" />
                Wochenendzuschläge (steuerfrei)
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="saturdayBonus" className="text-slate-300">Samstag (%)</Label>
                  <Input
                    id="saturdayBonus"
                    type="number"
                    step="1"
                    value={settings.weekendBonuses.saturday}
                    onChange={(e) => updateWeekendBonuses('saturday', parseInt(e.target.value) || 0)}
                    className="text-right bg-white/10 border-white/20 text-slate-200"
                  />
                </div>

                <div>
                  <Label htmlFor="sundayBonus" className="text-slate-300">Sonntag (%)</Label>
                  <Input
                    id="sundayBonus"
                    type="number"
                    step="1"
                    value={settings.weekendBonuses.sunday}
                    onChange={(e) => updateWeekendBonuses('sunday', parseInt(e.target.value) || 0)}
                    className="text-right bg-white/10 border-white/20 text-slate-200"
                  />
                </div>
              </div>
              
              <div className="mt-4 glass-card border-amber-500/20 p-3 rounded-lg">
                <p className="text-sm text-amber-300">
                  <strong>💡 Hinweis:</strong> Wochenendzuschläge werden zusätzlich zu Schichtzuschlägen berechnet.
                  Beispiel: Spätschicht (15%) an Sonntag (25%) = 15% + 25% = 40% Zuschlag insgesamt.
                </p>
              </div>
            </div>

            <Separator className="border-white/30" />

            {/* Leistungsprämie */}
            <div>
              <h3 className="text-xl font-black text-slate-800 mb-6">
                📈 <span className="font-black">Leistungsprämie</span>
              </h3>
              
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 p-6 rounded-xl mb-6">
                <div className="flex items-center justify-between mb-4">
                  <Label className="text-lg font-black text-green-800">💰 Leistungsprämie aktivieren</Label>
                  <Switch
                    checked={settings.leistungsentgeld?.enabled || false}
                    onCheckedChange={(checked) => updateSettings({
                      leistungsentgeld: {
                        enabled: checked,
                        percentage: settings.leistungsentgeld?.percentage || 10
                      }
                    })}
                  />
                </div>
                
                {settings.leistungsentgeld?.enabled && (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="leistungsentgeld" className="text-sm font-bold text-green-700">
                        Prozentsatz vom Brutto-Grundgehalt (%)
                      </Label>
                      <Input
                        id="leistungsentgeld"
                        type="number"
                        step="1"
                        value={settings.leistungsentgeld?.percentage || 0}
                        onChange={(e) => updateSettings({
                          leistungsentgeld: {
                            enabled: settings.leistungsentgeld?.enabled || false,
                            percentage: parseInt(e.target.value) || 0
                          }
                        })}
                        className="text-right font-bold border-2 border-green-200 focus:border-green-400"
                        placeholder="10"
                      />
                    </div>
                    <div className="text-sm text-green-700 bg-green-100 p-3 rounded-lg border border-green-300">
                      <strong>📊 Beispiel:</strong> Bei gearbeitetem Brutto-Grundgehalt von 2.520€ und 10% = <strong>252€</strong> Leistungsprämie
                    </div>
                  </div>
                )}
                
                <div className="mt-4 text-sm text-green-600 bg-green-50 p-3 rounded-lg border border-green-200">
                  <strong>ℹ️ Hinweis:</strong><br/>
                  • Leistungsprämie wird vom tatsächlich gearbeiteten Brutto-Grundgehalt berechnet<br/>
                  • Ist <strong>steuerpflichtig</strong> und wird mit dem Gehalt versteuert
                </div>
              </div>
            </div>

            <Separator className="border-white/30" />

            {/* Special Payments - NEW FEATURE */}
            <div>
              <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
                🎁 <span className="font-black">Sonderzahlungen</span>
              </h3>
              
              {/* Weihnachtsgeld */}
              <div className="bg-gradient-to-r from-red-50 to-green-50 border-2 border-red-300 p-6 rounded-xl mb-6">
                <div className="flex items-center justify-between mb-4">
                  <Label className="text-lg font-black text-red-800">🎄 Weihnachtsgeld</Label>
                  <Switch
                    checked={settings.specialPayments.weihnachtsgeld.enabled}
                    onCheckedChange={(checked) => updateSettings({
                      specialPayments: {
                        ...settings.specialPayments,
                        weihnachtsgeld: { ...settings.specialPayments.weihnachtsgeld, enabled: checked }
                      }
                    })}
                  />
                </div>
                
                {settings.specialPayments.weihnachtsgeld.enabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-slate-700">Prozentsatz (%)</Label>
                      <Input
                        type="number"
                        step="1"
                        value={settings.specialPayments.weihnachtsgeld.percentage}
                        onChange={(e) => updateSettings({
                          specialPayments: {
                            ...settings.specialPayments,
                            weihnachtsgeld: { 
                              ...settings.specialPayments.weihnachtsgeld, 
                              percentage: parseInt(e.target.value) || 0 
                            }
                          }
                        })}
                        className="text-right font-bold border-2 border-red-200 focus:border-red-400"
                        placeholder="50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-slate-700">Auszahlungsmonat</Label>
                      <Select
                        value={settings.specialPayments.weihnachtsgeld.month.toString()}
                        onValueChange={(value) => updateSettings({
                          specialPayments: {
                            ...settings.specialPayments,
                            weihnachtsgeld: { 
                              ...settings.specialPayments.weihnachtsgeld, 
                              month: parseInt(value) 
                            }
                          }
                        })}
                      >
                        <SelectTrigger className="font-bold border-2 border-red-200 focus:border-red-400">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="11"><strong>November</strong></SelectItem>
                          <SelectItem value="12"><strong>Dezember</strong></SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </div>

              {/* Urlaubsgeld */}
              <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-300 p-6 rounded-xl">
                <div className="flex items-center justify-between mb-4">
                  <Label className="text-lg font-black text-blue-800">🏖️ Urlaubsgeld</Label>
                  <Switch
                    checked={settings.specialPayments.urlaubsgeld.enabled}
                    onCheckedChange={(checked) => updateSettings({
                      specialPayments: {
                        ...settings.specialPayments,
                        urlaubsgeld: { ...settings.specialPayments.urlaubsgeld, enabled: checked }
                      }
                    })}
                  />
                </div>
                
                {settings.specialPayments.urlaubsgeld.enabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-slate-700">Prozentsatz (%)</Label>
                      <Input
                        type="number"
                        step="1"
                        value={settings.specialPayments.urlaubsgeld.percentage}
                        onChange={(e) => updateSettings({
                          specialPayments: {
                            ...settings.specialPayments,
                            urlaubsgeld: { 
                              ...settings.specialPayments.urlaubsgeld, 
                              percentage: parseInt(e.target.value) || 0 
                            }
                          }
                        })}
                        className="text-right font-bold border-2 border-blue-200 focus:border-blue-400"
                        placeholder="30"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-slate-700">Auszahlungsmonat</Label>
                      <Select
                        value={settings.specialPayments.urlaubsgeld.month.toString()}
                        onValueChange={(value) => updateSettings({
                          specialPayments: {
                            ...settings.specialPayments,
                            urlaubsgeld: { 
                              ...settings.specialPayments.urlaubsgeld, 
                              month: parseInt(value) 
                            }
                          }
                        })}
                      >
                        <SelectTrigger className="font-bold border-2 border-blue-200 focus:border-blue-400">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5"><strong>Mai</strong></SelectItem>
                          <SelectItem value="6"><strong>Juni</strong></SelectItem>
                          <SelectItem value="7"><strong>Juli</strong></SelectItem>
                          <SelectItem value="8"><strong>August</strong></SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="mt-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-400 p-4 rounded-xl">
                <p className="text-sm text-yellow-800">
                  <strong className="font-black text-yellow-900">✨ Beispiele:</strong> Weihnachtsgeld: 50% = 1.575€ bei 3.150€ Grundgehalt | 
                  Urlaubsgeld: 30% = 945€ bei 3.150€ Grundgehalt
                </p>
                <p className="text-sm text-red-600 mt-2 font-black">
                  ⚠️ <strong>WICHTIG:</strong> Sonderzahlungen sind in Deutschland steuerpflichtig und werden mit dem regulären Einkommen versteuert!
                </p>
              </div>
            </div>

            <Separator className="border-white/30" />

            {/* Tax Settings */}
            <div>
              <h3 className="text-xl font-black text-slate-800 mb-6">
                📊 <span className="font-black">Steuerliche Einstellungen</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label htmlFor="taxClass" className="text-sm font-bold text-slate-700">Steuerklasse</Label>
                  <Select
                    value={settings.taxSettings.taxClass.toString()}
                    onValueChange={(value) => updateTaxSettings({ taxClass: parseInt(value) })}
                  >
                    <SelectTrigger className="font-bold border-2 border-blue-200 focus:border-blue-400">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1"><strong>Klasse I (ledig)</strong></SelectItem>
                      <SelectItem value="2"><strong>Klasse II (alleinerziehend)</strong></SelectItem>
                      <SelectItem value="3"><strong>Klasse III (verheiratet, Alleinverdiener)</strong></SelectItem>
                      <SelectItem value="4"><strong>Klasse IV (verheiratet, beide berufstätig)</strong></SelectItem>
                      <SelectItem value="5"><strong>Klasse V (verheiratet, Partner Klasse III)</strong></SelectItem>
                      <SelectItem value="6"><strong>Klasse VI (Zweitjob)</strong></SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="childAllowance" className="text-sm font-bold text-slate-700">Kinderfreibetrag</Label>
                  <Input
                    id="childAllowance"
                    type="number"
                    step="0.5"
                    value={settings.taxSettings.childAllowance}
                    onChange={(e) => updateTaxSettings({ childAllowance: parseFloat(e.target.value) || 0 })}
                    className="text-right font-bold border-2 border-green-200 focus:border-green-400"
                  />
                </div>
              </div>

              {/* Bundesland Selection */}
              <div className="mt-6 space-y-3">
                <Label className="text-sm font-bold text-slate-700">🏛️ Bundesland auswählen</Label>
                <Select
                  value={settings.taxSettings.bundesland}
                  onValueChange={(value) => 
                    updateTaxSettings({ bundesland: value })
                  }
                >
                  <SelectTrigger className="font-bold border-2 border-purple-200 focus:border-purple-400">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baden-wuerttemberg"><strong>🏔️ Baden-Württemberg</strong></SelectItem>
                    <SelectItem value="bayern"><strong>🥨 Bayern</strong></SelectItem>
                    <SelectItem value="berlin"><strong>🐻 Berlin</strong></SelectItem>
                    <SelectItem value="brandenburg"><strong>🌲 Brandenburg</strong></SelectItem>
                    <SelectItem value="bremen"><strong>⚓ Bremen</strong></SelectItem>
                    <SelectItem value="hamburg"><strong>🚢 Hamburg</strong></SelectItem>
                    <SelectItem value="hessen"><strong>🏭 Hessen</strong></SelectItem>
                    <SelectItem value="mecklenburg-vorpommern"><strong>🏖️ Mecklenburg-Vorpommern</strong></SelectItem>
                    <SelectItem value="niedersachsen"><strong>🌾 Niedersachsen</strong></SelectItem>
                    <SelectItem value="nordrhein-westfalen"><strong>⚡ Nordrhein-Westfalen</strong></SelectItem>
                    <SelectItem value="rheinland-pfalz"><strong>🍷 Rheinland-Pfalz</strong></SelectItem>
                    <SelectItem value="saarland"><strong>⚒️ Saarland</strong></SelectItem>
                    <SelectItem value="sachsen"><strong>🏰 Sachsen</strong></SelectItem>
                    <SelectItem value="sachsen-anhalt"><strong>⛪ Sachsen-Anhalt</strong></SelectItem>
                    <SelectItem value="schleswig-holstein"><strong>🌊 Schleswig-Holstein</strong></SelectItem>
                    <SelectItem value="thueringen"><strong>🌲 Thüringen</strong></SelectItem>
                  </SelectContent>
                </Select>
                <div className="text-xs text-slate-600 bg-purple-50 p-3 rounded-lg border border-purple-200">
                  <div className="font-bold text-purple-800 mb-1">📍 Regionale Unterschiede:</div>
                  <div><strong>Kirchensteuer:</strong> {settings.taxSettings.bundesland === 'bayern' || settings.taxSettings.bundesland === 'baden-wuerttemberg' 
                    ? '8% (Bayern/Baden-Württemberg)' 
                    : '9% (alle anderen Bundesländer)'}</div>
                  <div><strong>Beitragsbemessungsgrenze RV/AV:</strong> {
                      ['brandenburg', 'mecklenburg-vorpommern', 'sachsen', 'sachsen-anhalt', 'thueringen'].includes(settings.taxSettings.bundesland) 
                        ? '7.450€/Monat (Ostdeutschland)' 
                        : '7.550€/Monat (Westdeutschland)'
                    }</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <div className="flex items-center space-x-3">
                  <Switch
                    id="churchTax"
                    checked={settings.taxSettings.churchTax}
                    onCheckedChange={(checked) => updateTaxSettings({ churchTax: checked })}
                  />
                  <Label htmlFor="churchTax" className="text-sm font-bold text-slate-700">⛪ Kirchensteuer ({settings.taxSettings.bundesland === 'bayern' || settings.taxSettings.bundesland === 'baden-wuerttemberg' ? '8%' : '9%'})</Label>
                </div>

                <div className="flex items-center space-x-3">
                  <Switch
                    id="solidarityTax"
                    checked={settings.taxSettings.solidarityTax}
                    onCheckedChange={(checked) => updateTaxSettings({ solidarityTax: checked })}
                  />
                  <Label htmlFor="solidarityTax" className="text-sm font-bold text-slate-700">🤝 Solidaritätszuschlag</Label>
                </div>

                <div className="flex items-center space-x-3">
                  <Switch
                    id="hasChildren"
                    checked={settings.taxSettings.hasChildren}
                    onCheckedChange={(checked) => updateTaxSettings({ hasChildren: checked })}
                  />
                  <Label htmlFor="hasChildren" className="text-sm font-bold text-slate-700">👶 Kinder vorhanden</Label>
                </div>
              </div>
              
              <div className="mt-4 text-xs text-slate-500">
                <div className="font-bold text-slate-700 mb-1">ℹ️ Auswirkungen:</div>
                <div><strong>Kinder:</strong> {settings.taxSettings.hasChildren ? 'Pflegeversicherung 1,7% (reduziert)' : 'Pflegeversicherung 2,0% (Vollbeitrag)'}</div>
              </div>
            </div>

            <Separator className="border-white/30" />

            {/* Display Options */}
            <div>
              <h3 className="text-xl font-black text-slate-800 mb-6">👁️ <span className="font-black">Anzeige-Optionen</span></h3>
              
              <div className="flex items-center space-x-3">
                <Switch
                  id="showNetCalculation"
                  checked={settings.showNetCalculation}
                  onCheckedChange={(checked) => updateSettings({ showNetCalculation: checked })}
                />
                <Label htmlFor="showNetCalculation" className="text-sm font-bold text-slate-700">💰 Netto-Berechnung anzeigen</Label>
              </div>
              <p className="text-xs text-slate-600 mt-2 font-medium">
                Zeigt zusätzlich zur Brutto-Berechnung auch die detaillierte Netto-Berechnung mit allen Abzügen an
              </p>
            </div>

            <Separator className="border-slate-300" />

            {/* Information */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 p-6 rounded-xl">
              <h4 className="font-black text-blue-800 mb-4 text-lg">💡 Deutsche Lohnberechnung 2024</h4>
              <ul className="text-sm text-blue-700 space-y-2">
                <li className="flex items-start gap-2"><span className="font-bold">•</span> <strong>Stundenlohn-Formel:</strong> (3 × Monatsgehalt) ÷ (13 × Wochenstunden) - berücksichtigt Quartalsschwankungen</li>
                <li className="flex items-start gap-2"><span className="font-bold">•</span> <strong>Progressive Lohnsteuer:</strong> 0% bis 11.784€, dann 14%-42% je nach Einkommen (bundeseinheitlich)</li>
                <li className="flex items-start gap-2"><span className="font-bold">•</span> <strong>Sozialversicherung 2024:</strong> KV 7,3%, PV 1,7-2,0%, RV 9,3%, ALV 1,3% (+ Zusatzbeiträge)</li>
                <li className="flex items-start gap-2"><span className="font-bold">•</span> <strong>Bundeslandspezifisch:</strong> Kirchensteuer 8% (BY/BW) oder 9%, Ost/West-Unterschiede bei Beitragsbemessungsgrenzen</li>
                <li className="flex items-start gap-2"><span className="font-bold">•</span> <strong>Steuerfreie Zuschläge:</strong> Schicht- und Wochenendzuschläge bis zu bestimmten Grenzen</li>
                <li className="flex items-start gap-2"><span className="font-bold">•</span> <strong>Sonderzahlungen:</strong> Weihnachts-/Urlaubsgeld sind steuerpflichtig und werden mit versteuert</li>
                <li className="flex items-start gap-2"><span className="font-bold">•</span> <strong>Pflegeversicherung:</strong> Kinderlose zahlen 0,35% Zuschlag (2,0% statt 1,7%)</li>
                <li className="flex items-start gap-2"><span className="font-bold">•</span> <strong>Rechtlicher Hinweis:</strong> Für exakte steuerliche Beratung konsultieren Sie einen Steuerberater</li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 pt-6">
              <Button variant="outline" onClick={onClose} className="border-2 border-slate-300 text-slate-700 hover:bg-slate-50 font-bold">
                ❌ Abbrechen
              </Button>
              <Button onClick={onClose} className="bg-gradient-to-r from-blue-500 to-purple-600 text-white font-black text-lg px-8 py-3">
                ✅ Einstellungen speichern
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}