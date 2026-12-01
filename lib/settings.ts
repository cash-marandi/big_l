import { store } from "@/lib/db";

export interface CompanySettings {
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  vatNumber: string;
  regNumber: string;
  bankName: string;
  bankAccount: string;
  bankBranch: string;
  defaultTaxRate: string;
  paymentTerms: string;
  contactEmail: string;
  [key: string]: string;
}

const DEFAULTS: CompanySettings = {
  companyName: "Select Group (Pty) Ltd",
  companyEmail: "info@selectgroup.co.za",
  companyPhone: "+27 13 347 0200",
  companyAddress: "Suite 108, Nelmed Building, Nelspruit, Mpumalanga, South Africa",
  vatNumber: "",
  regNumber: "",
  bankName: "",
  bankAccount: "",
  bankBranch: "",
  defaultTaxRate: "15",
  paymentTerms: "30",
  contactEmail: "info@selectgroup.co.za",
};

export async function getSettings(): Promise<CompanySettings> {
  try {
    const map = Object.fromEntries(store.all("settings").map((s) => [s.key, s.value]));
    return { ...DEFAULTS, ...map };
  } catch {
    return { ...DEFAULTS };
  }
}