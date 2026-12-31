export type ProjectCategory = 'All' | 'Web Application' | 'AI Integration' | 'Cybersecurity & Tooling';

export interface ProjectScreenshot {
  src: string;
  src720?: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export interface ProjectItem {
  id: string;
  slug: string;
  name: string;
  category: Exclude<ProjectCategory, 'All'>;
  categories: Exclude<ProjectCategory, 'All'>[];
  engagementType:
    | 'Independent engineering project'
    | 'Demonstration project'
    | 'Client project'
    | 'Commercially released product'
    | 'Under development';
  status: string;
  tagline: string;
  description: string;
  challenge: string;
  objectives: string[];
  approach: string;
  developmentChallenges: string[];
  relatedService: string;
  relatedIndustry?: string;
  architectureHighlights: string[];
  technologies: string[];
  verifiedTesting: string[];
  securityConsiderations: string[];
  actualOutcomes: string[];
  /** Public deployment URL, even if the host needs to wake the demo. */
  liveUrl?: string;
  liveNote?: string;
  /** Optional public source repository URL (set only when verified public). */
  repoUrl?: string;
  screenshots?: readonly ProjectScreenshot[];
  featured: boolean;
}

/**
 * Portfolio registry containing strictly verified project information.
 * Private or unauthorized client work (e.g., VS Intelligence) is excluded
 * until explicit written disclosure approval is recorded.
 */
export const PROJECTS: ProjectItem[] = [
  {
    id: 'notsopedia',
    slug: 'notsopedia',
    name: 'Notsopedia',
    category: 'Web Application',
    categories: ['Web Application', 'AI Integration'],
    engagementType: 'Independent engineering project',
    status: 'Live public demonstration · Source publicly inspectable',
    tagline: 'A multi-subject learning workspace with searchable notes and AI study tools.',
    description:
      'Notsopedia brings community notes, a subject-based library, and study tools into one student workspace. Its public interface exposes an AI Tutor and AI Workspace, alongside the note library.',
    challenge:
      'Help students find and organize learning resources across subjects without scattering their study material across separate tools.',
    objectives: [
      'Centralize multi-subject study resources behind fast client-side filtering and search',
      'Combine document reading, study collections, and AI-assisted study views in one interface',
      'Support responsive mobile reading alongside desktop workspace workflows',
    ],
    approach:
      'Use a searchable, filterable library as the entry point, with reading, collections, and AI-assisted study views alongside it.',
    developmentChallenges: [
      'Balancing instant subject filtering and responsive layouts on smaller mobile screens',
      'Structuring guest-accessible browsing separately from authenticated authoring and admin flows',
      'Coordinating frontend reading workflows with backend APIs and export generation (PptxGenJS)',
    ],
    relatedService: 'web-application-development',
    relatedIndustry: 'education-and-training',
    architectureHighlights: [
      'Public study hub and multi-subject catalogue with search and subject filters',
      'AI Tutor and AI Workspace 2.0 views, with model output dependent on the deployment and account access',
      'Source implements sign-in, administration, document reading, and PowerPoint export',
      'The live site exposes a web app manifest and registers a service worker',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Express', 'Supabase', 'PptxGenJS'],
    verifiedTesting: [
      'Live guest study hub inspected across desktop (1440×1000) and mobile (390×844) viewports',
      'Live AI Workspace guest view verified displaying clean empty state without exposing private chats',
      'Public repository and deployed web app manifest / service worker availability checked directly',
    ],
    securityConsiderations: [
      'Guest views remain separated from authenticated administration and account actions',
      'AI output availability is gated behind server configuration and account access rather than exposed keys',
      'No fabricated user metrics or private student records are displayed publicly',
    ],
    actualOutcomes: [
      'Published as a live, publicly accessible independent learning workspace with inspectable source code',
      'No third-party commercial revenue, user count, or institution adoption is claimed',
    ],
    liveUrl: 'https://notsopedia.vercel.app/',
    repoUrl: 'https://github.com/chetanaagle2007-sudo/notsopedia-vercel',
    screenshots: [
      {
        src: '/images/projects/notsopedia/notsopedia-desktop.webp',
        src720: '/images/projects/notsopedia/notsopedia-desktop-720.webp',
        width: 1440,
        height: 1000,
        alt: 'Notsopedia study hub with subject filters and study tools',
        caption: 'Live guest study hub · Desktop',
      },
      {
        src: '/images/projects/notsopedia/notsopedia-mobile.webp',
        width: 390,
        height: 844,
        alt: 'Notsopedia study hub with stacked controls at phone width',
        caption: 'Live guest study hub · Mobile',
      },
      {
        src: '/images/projects/notsopedia/notsopedia-workspace.webp',
        src720: '/images/projects/notsopedia/notsopedia-workspace-720.webp',
        width: 1440,
        height: 1000,
        alt: 'Notsopedia AI Workspace guest view with an empty conversation',
        caption: 'Live AI Workspace · Guest view',
      },
    ],
    featured: true,
  },
  {
    id: 'pdf-malware-analysis',
    slug: 'pdf-malware-analysis',
    name: 'PDF Malware Analysis Toolkit',
    category: 'Cybersecurity & Tooling',
    categories: ['Cybersecurity & Tooling'],
    engagementType: 'Independent engineering project',
    status: 'Live public demonstration · Source publicly inspectable',
    tagline:
      'Static-analysis security toolkit and web triage UI for inspecting suspicious PDF structures without execution.',
    description:
      'A Python toolkit with a Streamlit interface for static PDF triage. It inspects PDF structure and indicator patterns without executing embedded content, then presents findings for human review.',
    challenge:
      'Help a reviewer decide which suspicious PDF files need deeper investigation while keeping the initial review separate from document execution.',
    objectives: [
      'Parse raw PDF object structures and suspicious indicators deterministically without executing scripts',
      'Present triage findings cleanly in a browser UI for rapid human review',
      'Support repeatable text report and CLI JSON output for downstream investigation workflows',
    ],
    approach:
      'Inspect document structure, present the resulting indicators in a triage interface, and export findings to a structured report for further review.',
    developmentChallenges: [
      'Handling malformed or obfuscated PDF structures defensively without crashing the triage pipeline',
      'Keeping heuristic summaries transparent so analysts never mistake triage indicators for a safety guarantee',
      'Presenting multi-tab indicator details cleanly in both desktop and narrow mobile viewports',
    ],
    relatedService: 'custom-software-development',
    relatedIndustry: 'engineering-and-manufacturing',
    architectureHighlights: [
      'Python and pikepdf parse PDF objects and inspect document structure',
      'Heuristics report suspicious indicators, embedded files and extracted network references',
      'The live Streamlit app analyzed a synthetic blank PDF and showed the findings tabs. Source also provides text reports and CLI JSON output',
      'The risk summary supports triage and does not establish whether a file is safe',
    ],
    technologies: ['Python 3', 'pikepdf', 'Streamlit'],
    verifiedTesting: [
      'Live Streamlit app tested with a synthetic blank PDF, verifying findings tabs rendered cleanly',
      'Desktop (1440×670) and mobile (390×670) upload screen layouts verified via real screenshots',
      'Public repository verified containing CLI JSON and text report export code paths',
    ],
    securityConsiderations: [
      'Performs static structural parsing only — never executes embedded JavaScript or external payloads',
      'Explicitly frames risk scores as triage signals for human review, never a definitive malware-free verdict',
      'Tested publicly using synthetic blank files rather than live client documents or active malware samples',
    ],
    actualOutcomes: [
      'Published as a live, inspectable static-analysis security demonstration with public Python source code',
      'Demonstrates defensive parsing, structured reporting, and honest risk framing for custom internal tooling',
    ],
    liveUrl: 'https://pdfmalwareanalysisnew-fbrkbgddzhyv9wkas2kee7.streamlit.app/',
    liveNote: 'The hosted demo may take time to start on Streamlit.',
    repoUrl: 'https://github.com/chetanaagle2007-sudo/PDF_Malware_Analysis_New',
    screenshots: [
      {
        src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-synthetic-result.webp',
        src720: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-synthetic-result-720.webp',
        width: 1440,
        height: 800,
        alt: 'Live PDF analysis results for a blank synthetic file, with findings tabs',
        caption: 'Live results · Synthetic blank PDF',
      },
      {
        src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-desktop.webp',
        src720: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-desktop-720.webp',
        width: 1440,
        height: 670,
        alt: 'Streamlit toolkit upload screen on a desktop',
        caption: 'Live upload screen · Desktop',
      },
      {
        src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-mobile.webp',
        width: 390,
        height: 670,
        alt: 'Streamlit toolkit upload screen on a phone',
        caption: 'Live upload screen · Mobile',
      },
    ],
    featured: true,
  },
];

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'All',
  'Web Application',
  'AI Integration',
  'Cybersecurity & Tooling',
];
