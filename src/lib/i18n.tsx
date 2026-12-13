"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "mr" | "hi";

const dict = {
  en: {
    dashboard: "Dashboard", patients: "Patients", admissions: "Admissions & Beds", counselling: "Counselling",
    treatment: "Treatment Plans", dailyCare: "Daily Care & Vitals", medicines: "Medicines", billing: "Billing",
    followUps: "Follow-ups", family: "Family Visits", reports: "Reports", staff: "Staff", settings: "Settings", centres: "Centres",
    search: "Search patient by name, reg no or phone", newPatient: "New Patient", newAdmission: "New Admission",
    takePayment: "Take Payment", todaysTasks: "Today's tasks", logout: "Log out", save: "Save", cancel: "Cancel",
    saved: "Saved", inCenter: "Residents in center", bedsFree: "Beds free", sessionsToday: "Sessions today",
    pendingPayments: "Pending payments", followUpsDue: "Follow-ups due", admittedToday: "Admitted today",
    goodMorning: "Good morning", more: "More",
  },
  mr: {
    dashboard: "डॅशबोर्ड", patients: "रुग्ण", admissions: "दाखल व खाटा", counselling: "समुपदेशन",
    treatment: "उपचार योजना", dailyCare: "दैनंदिन काळजी", medicines: "औषधे", billing: "बिलिंग",
    followUps: "पाठपुरावा", family: "कुटुंब भेटी", reports: "अहवाल", staff: "कर्मचारी", settings: "सेटिंग्ज", centres: "केंद्रे",
    search: "नाव, नोंदणी क्र. किंवा फोनने रुग्ण शोधा", newPatient: "नवीन रुग्ण", newAdmission: "नवीन दाखल",
    takePayment: "पेमेंट घ्या", todaysTasks: "आजची कामे", logout: "बाहेर पडा", save: "जतन करा", cancel: "रद्द करा",
    saved: "जतन केले", inCenter: "केंद्रातील निवासी", bedsFree: "रिकाम्या खाटा", sessionsToday: "आजची सत्रे",
    pendingPayments: "प्रलंबित पेमेंट", followUpsDue: "बाकी पाठपुरावा", admittedToday: "आज दाखल",
    goodMorning: "सुप्रभात", more: "अधिक",
  },
  hi: {
    dashboard: "डैशबोर्ड", patients: "मरीज़", admissions: "भर्ती और बिस्तर", counselling: "परामर्श",
    treatment: "उपचार योजना", dailyCare: "दैनिक देखभाल", medicines: "दवाइयाँ", billing: "बिलिंग",
    followUps: "फॉलो-अप", family: "परिवार मुलाक़ात", reports: "रिपोर्ट", staff: "कर्मचारी", settings: "सेटिंग्स", centres: "केंद्र",
    search: "नाम, रजि. नं. या फ़ोन से मरीज़ खोजें", newPatient: "नया मरीज़", newAdmission: "नई भर्ती",
    takePayment: "भुगतान लें", todaysTasks: "आज के काम", logout: "लॉग आउट", save: "सेव करें", cancel: "रद्द करें",
    saved: "सेव हो गया", inCenter: "केंद्र में निवासी", bedsFree: "खाली बिस्तर", sessionsToday: "आज के सत्र",
    pendingPayments: "बकाया भुगतान", followUpsDue: "बाकी फॉलो-अप", admittedToday: "आज भर्ती",
    goodMorning: "सुप्रभात", more: "और",
  },
} as const;

export type TKey = keyof (typeof dict)["en"];

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string }>({
  lang: "en", setLang: () => {}, t: (k) => dict.en[k],
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = localStorage.getItem("vm-lang") as Lang | null;
    if (saved && saved in dict) setLangState(saved);
  }, []);
  const setLang = (l: Lang) => { setLangState(l); localStorage.setItem("vm-lang", l); document.documentElement.lang = l; };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[lang][k] ?? dict.en[k] }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
