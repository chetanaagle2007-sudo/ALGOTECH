import { LegalPolicyPage } from '@/components/layout/LegalPolicyPage';

const sections = [
  [
    "Digital delivery",
    "Software, documentation, design assets and access instructions are delivered through the agreed digital channels. Physical shipping does not ordinarily apply.",
  ],
  [
    "Milestones and timelines",
    "The engagement documents describe planned milestones, deliverables and dependencies. Timing depends on scope, access, timely feedback and approved changes. Discuss revised dates when dependencies affect the schedule.",
  ],
  [
    "Review and acceptance",
    "Review each deliverable against the agreed acceptance criteria and report discrepancies through the project channel. The proposal decision in the client workspace records acceptance of a proposal version. Review of a delivered milestone follows the engagement terms.",
  ],
  [
    "Handover and ongoing maintenance",
    "Source code, documentation, deployment access and licences are handed over as agreed. Maintenance, updates and support may be arranged separately and apply for the scope and period agreed for the engagement.",
  ],
] as const;

export default function DeliveryPolicyPage() {
  return <LegalPolicyPage title="Digital Service Delivery Policy" description="How software deliverables, project reviews and handover work." path="/delivery-policy" sections={sections} />;
}
