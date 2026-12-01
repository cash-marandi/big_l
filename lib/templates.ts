// Client-safe stage templates for configurable project/job-card workflows.

export interface TemplateStage {
  key: string;
  label: string;
  defaultAssigneeRole?: string;
}
export interface StageTemplateDef {
  id: string;
  name: string;
  description: string;
  type: string;
  stages: TemplateStage[];
}

export const STAGE_TEMPLATES: StageTemplateDef[] = [
  {
    id: "nhbrc_housing",
    name: "NHBRC Housing — Structural Design",
    description: "Structural design → engineer review → NHBRC submission → approval → complete.",
    type: "STRUCTURAL_DESIGN",
    stages: [
      { key: "INQUIRY", label: "Enquiry & site info", defaultAssigneeRole: "STAFF" },
      { key: "QUOTATION", label: "Quotation & deposit", defaultAssigneeRole: "STAFF" },
      { key: "JOB_CARD", label: "Job card issued", defaultAssigneeRole: "ENGINEER" },
      { key: "DRAFTING", label: "Drafting structural drawings", defaultAssigneeRole: "DRAFTSMAN" },
      { key: "REVIEW", label: "Engineer review & approval", defaultAssigneeRole: "ENGINEER" },
      { key: "NHBRC", label: "Submit to NHBRC / print", defaultAssigneeRole: "ENGINEER" },
      { key: "APPROVED", label: "NHBRC plans approved", defaultAssigneeRole: "ENGINEER" },
      { key: "COMPLETE", label: "Complete & handover", defaultAssigneeRole: "ENGINEER" },
    ],
  },
  {
    id: "building",
    name: "Building / Construction Phase",
    description: "Site establishment → foundations → structure → roofing → services → handover.",
    type: "BUILDING",
    stages: [
      { key: "SITE_ESTABLISHMENT", label: "Site establishment", defaultAssigneeRole: "ENGINEER" },
      { key: "FOUNDATION", label: "Foundations", defaultAssigneeRole: "ENGINEER" },
      { key: "STRUCTURAL", label: "Structural building", defaultAssigneeRole: "ENGINEER" },
      { key: "ROOFING", label: "Roofing", defaultAssigneeRole: "ENGINEER" },
      { key: "SERVICES", label: "Services & finishes", defaultAssigneeRole: "ENGINEER" },
      { key: "HANDOVER", label: "Inspection & handover", defaultAssigneeRole: "ENGINEER" },
      { key: "COMPLETE", label: "Complete", defaultAssigneeRole: "ENGINEER" },
    ],
  },
  {
    id: "project_management",
    name: "Project Management",
    description: "Mobilise → monitor → quality → reporting → handover.",
    type: "PROJECT_MANAGEMENT",
    stages: [
      { key: "MOBILISE", label: "Mobilise & appoint", defaultAssigneeRole: "ENGINEER" },
      { key: "MONITOR", label: "Site monitoring", defaultAssigneeRole: "ENGINEER" },
      { key: "QUALITY", label: "Quality control", defaultAssigneeRole: "ENGINEER" },
      { key: "REPORTING", label: "Progress reporting", defaultAssigneeRole: "ENGINEER" },
      { key: "HANDOVER", label: "Handover", defaultAssigneeRole: "ENGINEER" },
      { key: "COMPLETE", label: "Complete", defaultAssigneeRole: "ENGINEER" },
    ],
  },
  {
    id: "commercial",
    name: "Commercial / Structural Design",
    description: "Design → review → approval → issue for construction.",
    type: "STRUCTURAL_DESIGN",
    stages: [
      { key: "INQUIRY", label: "Enquiry", defaultAssigneeRole: "STAFF" },
      { key: "QUOTATION", label: "Quotation & deposit", defaultAssigneeRole: "STAFF" },
      { key: "DRAFTING", label: "Drafting", defaultAssigneeRole: "DRAFTSMAN" },
      { key: "REVIEW", label: "Engineer review", defaultAssigneeRole: "ENGINEER" },
      { key: "ISSUED", label: "Issued for construction", defaultAssigneeRole: "ENGINEER" },
      { key: "COMPLETE", label: "Complete", defaultAssigneeRole: "ENGINEER" },
    ],
  },
  {
    id: "infrastructure",
    name: "Civil / Infrastructure",
    description: "Investigation → design → approval → construction support.",
    type: "INFRASTRUCTURE",
    stages: [
      { key: "INQUIRY", label: "Enquiry", defaultAssigneeRole: "STAFF" },
      { key: "INVESTIGATION", label: "Site investigation", defaultAssigneeRole: "ENGINEER" },
      { key: "DESIGN", label: "Design", defaultAssigneeRole: "ENGINEER" },
      { key: "APPROVAL", label: "Approvals", defaultAssigneeRole: "ENGINEER" },
      { key: "CONSTRUCTION", label: "Construction support", defaultAssigneeRole: "ENGINEER" },
      { key: "COMPLETE", label: "Complete", defaultAssigneeRole: "ENGINEER" },
    ],
  },
];

export function getTemplate(idOrType: string): StageTemplateDef | undefined {
  return (
    STAGE_TEMPLATES.find((t) => t.id === idOrType) ||
    STAGE_TEMPLATES.find((t) => t.type === idOrType) ||
    STAGE_TEMPLATES[0]
  );
}

export const JOB_CARD_TYPES = [
  { key: "STRUCTURAL_DESIGN", label: "Structural Design" },
  { key: "BUILDING", label: "Building / Construction" },
  { key: "PROJECT_MANAGEMENT", label: "Project Management" },
  { key: "INFRASTRUCTURE", label: "Civil / Infrastructure" },
  { key: "OTHER", label: "Other" },
];