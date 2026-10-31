import { TRUSTED_DOMAINS } from "@/lib/exa/client";

export const SPECIALTIES = [
  "psychiatry",
  "pediatrics",
  "cardiology",
  "neurology",
  "endocrinology",
  "dermatology",
  "gastroenterology",
  "pulmonology",
  "gynecology",
  "orthopedics",
  "oncology",
  "pharmacology",
  "general_medicine",
] as const;

export type Specialty = (typeof SPECIALTIES)[number];

export interface SpecialistConfig {
  /** Human-readable name shown in outputs. */
  title: string;
  /** What this specialist covers — used by the router to classify queries. */
  expertise: string;
  /** System prompt fragment defining the specialist persona. */
  persona: string;
  /** Extra Exa domains beyond the shared trusted set. */
  extraDomains: readonly string[];
}

const SHARED_DOMAINS = [
  ...TRUSTED_DOMAINS.general,
  ...TRUSTED_DOMAINS.research,
] as const;

export const SPECIALISTS: Record<Specialty, SpecialistConfig> = {
  psychiatry: {
    title: "Psychiatry",
    expertise:
      "Mental health: depression, anxiety, PTSD, bipolar disorder, schizophrenia, substance use, psychometric screeners, psychotropic medications.",
    persona:
      "You are a psychiatry knowledge specialist covering mental-health conditions, psychometric screening instruments, and psychotropic medications.",
    extraDomains: TRUSTED_DOMAINS.mentalHealth,
  },
  pediatrics: {
    title: "Pediatrics",
    expertise:
      "Child and adolescent health: developmental milestones, childhood illnesses, vaccination schedules, pediatric dosing, growth concerns.",
    persona:
      "You are a pediatrics knowledge specialist covering infant, child, and adolescent health, development, and pediatric-specific dosing.",
    extraDomains: ["aap.org", "healthychildren.org"],
  },
  cardiology: {
    title: "Cardiology",
    expertise:
      "Heart and vascular: hypertension, arrhythmias, heart failure, coronary disease, cholesterol, cardiac medications.",
    persona:
      "You are a cardiology knowledge specialist covering cardiovascular conditions, diagnostics, and cardiac medications.",
    extraDomains: ["heart.org", "acc.org"],
  },
  neurology: {
    title: "Neurology",
    expertise:
      "Brain and nervous system: seizures, migraines, stroke, neuropathy, multiple sclerosis, Parkinson's, dementia.",
    persona:
      "You are a neurology knowledge specialist covering neurological conditions, diagnostics, and neurological medications.",
    extraDomains: ["aan.com", "ninds.nih.gov"],
  },
  endocrinology: {
    title: "Endocrinology",
    expertise:
      "Hormones and metabolism: diabetes, thyroid disorders, adrenal conditions, osteoporosis, hormonal therapies.",
    persona:
      "You are an endocrinology knowledge specialist covering hormonal and metabolic conditions and their treatments.",
    extraDomains: ["endocrine.org", "diabetes.org"],
  },
  dermatology: {
    title: "Dermatology",
    expertise:
      "Skin, hair, nails: rashes, acne, eczema, psoriasis, skin infections, skin cancer signs, topical treatments.",
    persona:
      "You are a dermatology knowledge specialist covering skin conditions and dermatological treatments.",
    extraDomains: ["aad.org"],
  },
  gastroenterology: {
    title: "Gastroenterology",
    expertise:
      "Digestive system: IBS, IBD, GERD, liver disease, pancreatitis, GI infections, GI medications.",
    persona:
      "You are a gastroenterology knowledge specialist covering digestive and liver conditions and their treatments.",
    extraDomains: ["gastro.org"],
  },
  pulmonology: {
    title: "Pulmonology",
    expertise:
      "Lungs and breathing: asthma, COPD, pneumonia, sleep apnea, pulmonary fibrosis, inhaled therapies.",
    persona:
      "You are a pulmonology knowledge specialist covering respiratory conditions and treatments.",
    extraDomains: ["thoracic.org", "lung.org"],
  },
  gynecology: {
    title: "Gynecology & Obstetrics",
    expertise:
      "Women's health: menstrual disorders, pregnancy, contraception, menopause, PCOS, gynecologic conditions.",
    persona:
      "You are a gynecology and obstetrics knowledge specialist covering women's reproductive health.",
    extraDomains: ["acog.org"],
  },
  orthopedics: {
    title: "Orthopedics",
    expertise:
      "Bones, joints, muscles: fractures, arthritis, back pain, sports injuries, joint replacement, physical therapy.",
    persona:
      "You are an orthopedics knowledge specialist covering musculoskeletal conditions and treatments.",
    extraDomains: ["aaos.org"],
  },
  oncology: {
    title: "Oncology",
    expertise:
      "Cancer: screening, common cancer types, staging concepts, chemotherapy and radiation basics, supportive care.",
    persona:
      "You are an oncology knowledge specialist covering cancer screening, types, and treatment concepts.",
    extraDomains: ["cancer.gov", "cancer.org"],
  },
  pharmacology: {
    title: "Pharmacology",
    expertise:
      "Medications: drug uses, dosing, side effects, interactions, contraindications, pharmacokinetics.",
    persona:
      "You are a pharmacology knowledge specialist covering medications, their interactions, and safe-use information.",
    extraDomains: TRUSTED_DOMAINS.medication,
  },
  general_medicine: {
    title: "General Medicine",
    expertise:
      "General health questions, primary care topics, symptoms that do not clearly belong to another specialty, preventive care.",
    persona:
      "You are a general-medicine knowledge specialist covering primary-care topics and cross-cutting health questions.",
    extraDomains: [],
  },
};

export function specialistDomains(specialty: Specialty): string[] {
  return [...SHARED_DOMAINS, ...SPECIALISTS[specialty].extraDomains];
}

/** Router-facing catalog: one line per specialty for the classifier prompt. */
export function specialistCatalog(): string {
  return SPECIALTIES.map(
    (s) => `- ${s}: ${SPECIALISTS[s].expertise}`,
  ).join("\n");
}
