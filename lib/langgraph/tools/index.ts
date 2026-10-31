import { cloudinaryTools } from "./cloudinary";
import { ingestionTools } from "./ingestion";
import { chatTools } from "./chat";
import { clinicianTools } from "./clinician";
import { medicalTools } from "./medical";
import { infraTools } from "./infra";
import { consultMedicalSpecialists } from "../orchestrator";

export * from "./shared";
export * from "./cloudinary";
export * from "./ingestion";
export * from "./chat";
export * from "./clinician";
export * from "./medical";
export * from "./infra";
export { consultMedicalSpecialists } from "../orchestrator";

export const toolsByGraph = {
  onboarding: [...cloudinaryTools, ...ingestionTools],
  chat: [...chatTools, ...medicalTools, consultMedicalSpecialists],
  clinician: [...clinicianTools, ...medicalTools, consultMedicalSpecialists],
  infra: infraTools,
} as const;

export const allTools = [
  ...cloudinaryTools,
  ...ingestionTools,
  ...chatTools,
  ...clinicianTools,
  ...medicalTools,
  consultMedicalSpecialists,
  ...infraTools,
];
