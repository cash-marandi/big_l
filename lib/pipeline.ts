// Project pipeline stages — modelled on Select Group's real workflow:
// Enquiry -> Quotation -> Job Card (deposit) -> Drafting -> Engineer Review
// -> NHBRC / Print -> Approved -> Complete. (Plus an On Hold state.)
export interface PipelineStage {
  key: string;
  label: string;
  short: string;
}

export const PIPELINE: PipelineStage[] = [
  { key: "INQUIRY", label: "Enquiry", short: "Enquiry" },
  { key: "QUOTATION", label: "Quotation sent", short: "Quote" },
  { key: "JOB_CARD", label: "Job card / deposit", short: "Job card" },
  { key: "DRAFTING", label: "Drafting drawings", short: "Drafting" },
  { key: "REVIEW", label: "Engineer review", short: "Review" },
  { key: "NHBRC", label: "NHBRC / printing", short: "NHBRC" },
  { key: "APPROVED", label: "Plans approved", short: "Approved" },
  { key: "COMPLETE", label: "Complete", short: "Complete" },
];

export const PROJECT_STATUSES = [...PIPELINE.map((p) => p.key), "ON_HOLD"];

export function stageIndex(status: string): number {
  return PIPELINE.findIndex((p) => p.key === status);
}

export function stageLabel(status: string): string {
  if (status === "ON_HOLD") return "On hold";
  return PIPELINE.find((p) => p.key === status)?.label || status;
}