import type { ProjectScreenshot } from './projects.ts';

export interface OfferingCategory {
  id: 'solutions' | 'products' | 'ai-research';
  name: string;
  tagline: string;
  description: string;
  ctaLabel: string;
  to: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ExternalListingRef {
  platform: string;
  url: string;
  verificationNote: string;
}

export interface ProductItem {
  slug: string;
  name: string;
  shortTitle: string;
  eyebrow: string;
  metaDescription: string;
  summary: string;
  businessProblem: string;
  whoItServes: string[];
  developmentStage: string;
  stageCode: 'pre_revenue' | 'live_demo' | 'open_source_demo';
  ownershipType: string;
  checkoutEnabled: false;
  licensingState: string;
  priceDisplay: string;
  releaseStatus: string;
  supportedPlatforms: string[];
  technologies: string[];
  verifiedCapabilities: string[];
  prerequisites: string[];
  limitations: string[];
  includedItems: string[];
  excludedItems: string[];
  visualType: 'schematic' | 'screenshots';
  visualProvenance: string;
  screenshots?: readonly ProjectScreenshot[];
  liveDemoUrl?: string;
  repoUrl?: string;
  externalListings?: readonly ExternalListingRef[];
  quoteServiceParam: string;
  relatedServiceSlugs: string[];
  relatedIndustrySlug?: string;
  relatedProjectSlug?: string;
  faqs: ProductFaq[];
}

export interface CandidateProduct {
  name: string;
  category: 'Development / portfolio reference' | 'AI research & experiment' | 'Interactive visualization concept';
  status: string;
  summary: string;
  availabilityNote: string;
  rightsNote: string;
}

/**
 * Public positioning categories — explicitly offering categories,
 * not registered corporate divisions or separate legal entities.
 */
export const OFFERING_CATEGORIES: readonly OfferingCategory[] = [
  {
    id: 'solutions',
    name: 'Solutions',
    tagline: 'Tailored engineering & operational software',
    description:
      'Custom web, mobile, desktop, CRM/ERP, cloud, and automation systems scoped around how your business actually operates.',
    ctaLabel: 'Explore Solutions & Industries',
    to: '/solutions',
  },
  {
    id: 'products',
    name: 'Products',
    tagline: 'Separated packages, licensing & live demos',
    description:
      'Buyer-oriented requirements, prerequisites, exclusions, and transparent licensing status for ALGOTECH software packages and public demos.',
    ctaLabel: 'Browse Product Hub',
    to: '/products',
  },
  {
    id: 'ai-research',
    name: 'AI Research & Experiments',
    tagline: 'Human-reviewed AI & defensive tooling',
    description:
      'Focused AI-assisted workflow experiments, static security triage utilities, and technical writing grounded in verifiable engineering.',
    ctaLabel: 'Inspect Projects & Insights',
    to: '/projects',
  },
];

/**
 * Published products with dedicated /products/:slug buyer-evaluation routes.
 * Direct self-serve checkout remains strictly disabled across every entry until
 * final owner-approved license terms and payment gateway checks are complete.
 */
export const PUBLISHED_PRODUCTS: readonly ProductItem[] = [
  {
    slug: 'ai-business-management-software',
    name: 'ALGOTECH AI Business Management Software',
    shortTitle: 'AI Business Management Software',
    eyebrow: 'Commercial Source-Code Edition · Enquiry Only',
    metaDescription:
      'Early-stage AI business management source-code package (React, TypeScript, FastAPI, PostgreSQL 17 + pgvector, Tauri v2 source). Licensing enquiry only.',
    summary:
      'A separated, clean-room buyer source-code package derived from ALGOTECH’s internal business management architecture—designed for technical teams seeking an extensible foundation with auth, tenant isolation, CRUD workflows, and pgvector-ready data modeling. Zero client data or client branding included.',
    businessProblem:
      'Small engineering teams and software buyers often want a structured multi-tenant business management codebase—covering authentication, role isolation, PostgreSQL vector storage, and a typed web UI—without building every foundational layer from scratch or inheriting locked-in SaaS seat costs.',
    whoItServes: [
      'Technical founders or SMEs with in-house engineers who want to self-host and customize an internal business management platform',
      'Software agencies looking for a clean separated reference architecture to adapt for client engagements',
      'Engineering teams evaluating React + FastAPI + PostgreSQL 17 (pgvector) multi-tenant source foundations',
    ],
    developmentStage: 'Early-stage · Pre-revenue · Not fully production-ready',
    stageCode: 'pre_revenue',
    ownershipType: 'ALGOTECH-owned separated commercial package',
    checkoutEnabled: false,
    licensingState:
      'Proposed non-exclusive commercial source-code license (final owner-approved license agreement pending before direct checkout is enabled)',
    priceDisplay: 'Licensing & pricing confirmed upon written enquiry (external listing verification pending)',
    releaseStatus: 'Enquiry only — direct website checkout disabled',
    supportedPlatforms: [
      'Web application source code (React + TypeScript + FastAPI + Python)',
      'Relational + vector database schema (PostgreSQL 17 + pgvector)',
      'Desktop wrapper source code (Tauri v2 source only — native compiled binaries excluded & unverified)',
    ],
    technologies: ['React', 'TypeScript', 'FastAPI', 'Python', 'PostgreSQL 17', 'pgvector', 'Tauri v2 (source)'],
    verifiedCapabilities: [
      'Separated buyer package passed PostgreSQL 17 + pgvector migration checks',
      'Local authentication, role checks, and tenant isolation verified in synthetic tests',
      'Synthetic CRUD workflows verified across core business management modules',
      'Frontend production build and backend automated test suite reported passing in owner-separated package verification',
    ],
    prerequisites: [
      'Buyer-provided PostgreSQL 17 database with pgvector extension enabled',
      'Buyer-managed Python, Node.js, and hosting/server environment',
      'Buyer-supplied AI provider API keys / credentials if enabling AI-assisted features',
      'Internal engineering capability to configure secrets, security hardening, backups, and production deployment',
    ],
    limitations: [
      'Early-stage, pre-revenue codebase — NOT presented as a turnkey, zero-config, or fully production-hardened SaaS product',
      'Native desktop binaries are excluded; the Tauri v2 desktop wrapper is source code only and native desktop builds remain unverified',
      'Live AI inference quality, uptime, and latency depend entirely on the buyer’s own model credentials and configuration',
      'Final commercial license agreement must be reviewed and approved by both parties before any paid transfer occurs',
    ],
    includedItems: [
      'Separated application source code (frontend + backend, zero private client data)',
      'Database schema and PostgreSQL 17 + pgvector migrations',
      'Synthetic demo/test data setup notes',
      'Setup and local verification documentation',
      'Tauri v2 desktop wrapper source files (uncompiled)',
    ],
    excludedItems: [
      'Native compiled desktop binaries (Windows / macOS / Linux installers)',
      'AI provider API keys, credits, or hosted model inference',
      'Cloud hosting, domain setup, deployment execution, and infrastructure bills',
      'Ongoing maintenance, SLA support, or custom feature development (quoted separately)',
      'Private client data, third-party production databases, or client branding',
      'Proprietary LoRA weights or fine-tuned model adapters',
    ],
    visualType: 'schematic',
    visualProvenance:
      'Architectural schematic (illustrative topology only — zero private client screenshots, branding, or customer data)',
    externalListings: [
      {
        platform: 'Payhip (external reference)',
        url: 'https://payhip.com/b/FKzot',
        verificationNote:
          'Public listing price, visibility, and payment gateway currency compatibility could not be verified automatically due to a Cloudflare security verification wall (HTTP 403). Direct checkout is not promoted as verified here.',
      },
      {
        platform: 'Fiverr (external reference)',
        url: 'https://www.fiverr.com/s/kXoLX5A',
        verificationNote:
          'Publicly viewable seller listing (algotech12) referencing complete source code, schema, and setup docs with buyer-provided PostgreSQL and AI keys. Treat scope written in your approved proposal as authoritative.',
      },
    ],
    quoteServiceParam: 'Custom Software',
    relatedServiceSlugs: ['custom-software-development', 'ai-automation', 'cloud-database-solutions'],
    relatedIndustrySlug: 'business-operations',
    faqs: [
      {
        question: 'Is this product production-ready out of the box with live AI enabled?',
        answer:
          'No. It is an early-stage, pre-revenue separated source-code package that passed local PostgreSQL 17 + pgvector migrations, synthetic CRUD, auth/role/tenant isolation, frontend build, and backend tests. Buyers must supply hosting, security hardening, and their own AI API credentials.',
      },
      {
        question: 'Are compiled desktop installers included?',
        answer:
          'No. Only the Tauri v2 desktop source code is included. Native compiled desktop binaries are excluded and native desktop builds are currently unverified.',
      },
      {
        question: 'Why is direct checkout disabled on this page?',
        answer:
          'The commercial license is currently a proposed non-exclusive license pending final owner-approved legal terms and verified payment-gateway compatibility. Use "Request product details" or "Ask about licensing" to receive accurate written terms first.',
      },
      {
        question: 'Are private client records or proprietary LoRA weights included?',
        answer:
          'No. The buyer package is separated cleanly with synthetic setup notes only. Zero client data, client deployments, or proprietary LoRA weights are ever included.',
      },
    ],
  },
  {
    slug: 'notsopedia',
    name: 'Notsopedia',
    shortTitle: 'Notsopedia',
    eyebrow: 'Live Public Demonstration · Education Workspace',
    metaDescription:
      'Live multi-subject learning workspace and searchable notes hub with AI Tutor views. Custom institute adaptation & licensing enquiry only.',
    summary:
      'Notsopedia brings community notes, subject-filtered browsing, reading views, collections, and AI Tutor / AI Workspace interfaces into one responsive student workspace. Evaluated here as a custom adaptation or licensing reference—not a self-serve checkout product.',
    businessProblem:
      'Coaching institutes, study communities, and training academies frequently scatter PDFs, syllabus links, and notes across messaging groups—making mobile revision slow and unstructured.',
    whoItServes: [
      'Coaching institutes and training academies evaluating a branded student notes portal',
      'Educators or product teams looking to commission a custom multi-subject learning web app',
      'Stakeholders inspecting ALGOTECH’s verified live web engineering before scoping a custom build',
    ],
    developmentStage: 'Live public demonstration · Independent engineering project',
    stageCode: 'live_demo',
    ownershipType: 'ALGOTECH independent engineering build',
    checkoutEnabled: false,
    licensingState: 'Custom institute adaptation or licensing enquiry only (not a self-serve checkout product)',
    priceDisplay: 'Scoped per custom institute brief',
    releaseStatus: 'Live public demo · Custom adaptation enquiry',
    supportedPlatforms: [
      'Responsive web application (desktop & mobile browsers)',
      'Installable web app manifest + service worker exposed on the live demo',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Express', 'Supabase', 'PptxGenJS'],
    verifiedCapabilities: [
      'Public multi-subject study hub with instant search and subject filtering',
      'Live mobile-responsive layout inspected at 390×844 and desktop 1440×1000',
      'AI Tutor and AI Workspace 2.0 interface views (model output gated behind deployment & account access)',
      'Source implements authentication, admin controls, document reading, and PowerPoint export',
    ],
    prerequisites: [
      'Custom branding, approved curriculum/notes ownership, and hosting configuration for institute deployments',
      'Backend AI provider credentials supplied by the operator if enabling AI tutor responses',
      'Written scope agreement covering custom roles, moderation, and batch structure',
    ],
    limitations: [
      'No commercial revenue, active student headcount, or institutional adoption is claimed',
      'Hosted public AI Workspace displays an empty guest state; live AI replies depend on configured backend keys and account permissions',
      'Not offered as an instant off-the-shelf self-serve subscription',
    ],
    includedItems: [
      'Publicly inspectable live demonstration and open source repository',
      'Optional custom adaptation & scoped proposal for institute-specific deployments',
    ],
    excludedItems: [
      'Instant self-serve checkout or pre-bundled paid SaaS plans',
      'Third-party copyrighted study notes or textbooks',
      'Hosted AI inference credits or ongoing server infrastructure bills',
    ],
    visualType: 'screenshots',
    visualProvenance:
      'Captured directly from the live public Notsopedia guest demonstration (https://notsopedia.vercel.app/)',
    screenshots: [
      {
        src: '/images/projects/notsopedia/notsopedia-desktop.webp',
        src720: '/images/projects/notsopedia/notsopedia-desktop-720.webp',
        width: 1440,
        height: 1000,
        alt: 'Notsopedia study hub with subject filters and study tools',
        caption: 'Live guest study hub · Desktop (public demo)',
      },
      {
        src: '/images/projects/notsopedia/notsopedia-mobile.webp',
        width: 390,
        height: 844,
        alt: 'Notsopedia study hub with stacked controls at phone width',
        caption: 'Live guest study hub · Mobile (public demo)',
      },
      {
        src: '/images/projects/notsopedia/notsopedia-workspace.webp',
        src720: '/images/projects/notsopedia/notsopedia-workspace-720.webp',
        width: 1440,
        height: 1000,
        alt: 'Notsopedia AI Workspace guest view with an empty conversation',
        caption: 'Live AI Workspace · Guest empty state',
      },
    ],
    liveDemoUrl: 'https://notsopedia.vercel.app/',
    repoUrl: 'https://github.com/chetanaagle2007-sudo/notsopedia-vercel',
    quoteServiceParam: 'Web Application',
    relatedServiceSlugs: ['web-application-development', 'ai-automation'],
    relatedIndustrySlug: 'education-and-training',
    relatedProjectSlug: 'notsopedia',
    faqs: [
      {
        question: 'Is the product name spelled Notsopedia or Notesopedia?',
        answer:
          'Verified directly on the live deployment (https://notsopedia.vercel.app/), the exact brand spelling across the title, header, and footer is "Notsopedia".',
      },
      {
        question: 'Can we adapt Notsopedia for our coaching institute?',
        answer:
          'Yes—as a custom-scoped engagement. Share your subject structure, batch workflow, and whether you need admission tracking or moderation tools via "Request product details".',
      },
      {
        question: 'Are AI answers guaranteed live in the public guest demo?',
        answer:
          'No. The guest view intentionally exposes an empty state without leaking private conversations. Live model responses depend on backend API configuration and authorized account access.',
      },
    ],
  },
  {
    slug: 'pdf-malware-analysis-toolkit',
    name: 'PDF Malware Analysis Toolkit',
    shortTitle: 'PDF Malware Analysis Toolkit',
    eyebrow: 'Open-Source Demonstration · Static Security Utility',
    metaDescription:
      'Python + Streamlit static-analysis PDF triage toolkit inspecting document structure without execution. Custom security workflow enquiry.',
    summary:
      'A Python and Streamlit static-analysis utility for inspecting suspicious PDF object structures, embedded files, and network indicators without executing embedded scripts—offered publicly as a live engineering demo and basis for custom internal document-triage tooling.',
    businessProblem:
      'Operations, QA, and security reviewers regularly receive untrusted PDF attachments and need a fast, structured first-pass structural review before opening files or escalating them for deeper analysis.',
    whoItServes: [
      'Technical teams seeking a custom static document intake or pre-screening triage pipeline',
      'Security learners and analysts inspecting open-source Python/pikepdf structural parsing patterns',
      'SMEs evaluating ALGOTECH’s defensive file-handling engineering before commissioning custom internal tooling',
    ],
    developmentStage: 'Live public demonstration · Open-source static triage utility',
    stageCode: 'open_source_demo',
    ownershipType: 'ALGOTECH independent engineering build',
    checkoutEnabled: false,
    licensingState: 'Public demonstration · Custom security workflow adaptation enquiry',
    priceDisplay: 'Scoped per custom tooling brief',
    releaseStatus: 'Live public demo · Custom adaptation enquiry',
    supportedPlatforms: [
      'Python 3 CLI with structured JSON / text report output (inspectable source)',
      'Streamlit browser triage UI (hosted demo may take time to wake)',
    ],
    technologies: ['Python 3', 'pikepdf', 'Streamlit'],
    verifiedCapabilities: [
      'Static PDF object parsing via pikepdf without executing embedded JavaScript or external payloads',
      'Heuristic reporting of suspicious indicators, embedded files, and extracted network references',
      'Verified live Streamlit analysis of a synthetic blank PDF displaying multi-tab findings',
      'Public source repository containing repeatable CLI JSON and text report export code paths',
    ],
    prerequisites: [
      'Isolated, non-privileged execution environment recommended for processing genuinely untrusted files',
      'Clear internal escalation procedures—human reviewers must validate triage findings',
      'Custom integration requirements documented before adapting into internal portals or APIs',
    ],
    limitations: [
      'Risk summaries support human triage ONLY and never guarantee that a PDF is safe or malware-free',
      'Not certified against enterprise AV/EDR benchmarks or compliance frameworks',
      'Public demo tested with synthetic blank files only—do not upload confidential client documents or active malware samples to the public Streamlit demo',
    ],
    includedItems: [
      'Publicly inspectable Streamlit demo and GitHub source repository',
      'Custom adaptation scoping for internal upload/triage workflows upon enquiry',
    ],
    excludedItems: [
      'Commercial antivirus guarantee, SOC monitoring, or 24/7 incident response SLA',
      'Uploading sensitive/regulated customer files to public demonstration hosting',
      'Self-serve checkout or paid enterprise license tiers',
    ],
    visualType: 'screenshots',
    visualProvenance:
      'Captured directly from the live public Streamlit demonstration using a synthetic blank PDF',
    screenshots: [
      {
        src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-synthetic-result.webp',
        src720: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-synthetic-result-720.webp',
        width: 1440,
        height: 800,
        alt: 'Live PDF analysis results for a blank synthetic file, with findings tabs',
        caption: 'Live results · Synthetic blank PDF only',
      },
      {
        src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-desktop.webp',
        src720: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-desktop-720.webp',
        width: 1440,
        height: 670,
        alt: 'Streamlit toolkit upload screen on a desktop',
        caption: 'Live upload screen · Desktop (public demo)',
      },
      {
        src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-mobile.webp',
        width: 390,
        height: 670,
        alt: 'Streamlit toolkit upload screen on a phone',
        caption: 'Live upload screen · Mobile (public demo)',
      },
    ],
    liveDemoUrl: 'https://pdfmalwareanalysisnew-fbrkbgddzhyv9wkas2kee7.streamlit.app/',
    repoUrl: 'https://github.com/chetanaagle2007-sudo/PDF_Malware_Analysis_New',
    quoteServiceParam: 'Custom Software',
    relatedServiceSlugs: ['custom-software-development', 'cloud-database-solutions'],
    relatedIndustrySlug: 'engineering-and-manufacturing',
    relatedProjectSlug: 'pdf-malware-analysis',
    faqs: [
      {
        question: 'Does a low risk score prove a PDF file is safe?',
        answer:
          'No. This toolkit performs static heuristic triage to help a human reviewer prioritize deeper inspection—it is not an antivirus guarantee or definitive safety verdict.',
      },
      {
        question: 'Can this triage logic be integrated into a private internal portal?',
        answer:
          'Yes. The Python parsing layer can be adapted behind an isolated backend queue inside a custom internal application, keeping untrusted files inside your own private infrastructure.',
      },
      {
        question: 'Should we upload confidential documents to the public Streamlit demo?',
        answer:
          'No. Use synthetic or non-sensitive test files on the public demo only.',
      },
    ],
  },
];

/**
 * Early-stage candidate concepts listed transparently without dedicated thin URLs,
 * unapproved prices, or unverified sale-readiness claims.
 */
export const CANDIDATE_PRODUCTS: readonly CandidateProduct[] = [
  {
    name: 'Aarya Messenger',
    category: 'Development / portfolio reference',
    status: 'Separate project — not offered for sale',
    summary:
      'Messaging application concept / separate development project. Referenced purely for capability transparency; zero separate deployment data or user records are shared or modified.',
    availabilityNote: 'Not listed for commercial checkout or licensing.',
    rightsNote: 'Excluded from public source archives and demo screenshots.',
  },
  {
    name: 'SafeAI Wallet API',
    category: 'AI research & experiment',
    status: 'Early development concept',
    summary:
      'Research concept exploring controlled API guardrails, spending limits, and approval boundaries around programmatic AI usage.',
    availabilityNote: 'Custom architecture enquiry only; not a certified payment or compliance product.',
    rightsNote: 'No financial compliance or production SLA claims.',
  },
  {
    name: '3D Furniture Showroom',
    category: 'Interactive visualization concept',
    status: 'Concept / prototype exploration',
    summary:
      'Interactive web-based product visualization concept intended for retail and interior teams evaluating browser 3D catalogs.',
    availabilityNote: 'Custom build enquiry only; no third-party 3D asset packs bundled or resold.',
    rightsNote: 'Zero unlicensed third-party models hosted publicly.',
  },
];
