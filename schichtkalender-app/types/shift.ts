export type ShiftType = 'frueh' | 'spaet' | 'nacht' | 'urlaub' | 'frei' | null;

// Special payments interface
export interface SpecialPayments {
  weihnachtsgeld: {
    enabled: boolean;
    percentage: number; // percentage of monthly base salary
    month: number; // 1-12 (which month to pay it)
  };
  urlaubsgeld: {
    enabled: boolean;
    percentage: number; // percentage of monthly base salary
    month: number; // 1-12 (which month to pay it)
  };
}

export interface ShiftData {
  date: string; // YYYY-MM-DD format
  type: ShiftType;
  hours?: number;
}

export interface SalarySettings {
  baseWage: number;
  paymentType: 'hourly' | 'monthly';
  monthlyHours: number; // Standard hours per month for monthly salary (default 160h for 40h/week)
  leistungsentgeld: {
    enabled: boolean;
    percentage: number; // percentage of base wage
  };
  shiftBonuses: {
    frueh: number; // percentage
    spaet: number; // percentage  
    nacht: number; // percentage
    urlaub: number; // percentage (usually 0, as vacation is paid as früh)
  };
  nightShiftBonus: {
    enabled: boolean;
    percentage: number; // percentage for night hours (20:00-06:00)
    startTime: string; // "20:00"
    endTime: string; // "06:00"
  };
  weekendBonuses: {
    saturday: number; // percentage
    sunday: number; // percentage
  };
  specialPayments: SpecialPayments;
  taxSettings: {
    taxClass: number; // 1-6
    churchTax: boolean;
    childAllowance: number;
    solidarityTax: boolean;
    hasChildren: boolean; // For Pflegeversicherung calculation
    bundesland: string; // German state for regional tax differences
  };
  showNetCalculation: boolean; // Whether to show net salary calculation
}

export interface MonthlyCalculation {
  grossSalary: number;
  netSalary: number;
  taxes: number;
  socialInsurance: number;
  totalWorkingDays: number;
  shiftBreakdown: {
    frueh: number;
    spaet: number;
    nacht: number;
    urlaub: number;
  };
}