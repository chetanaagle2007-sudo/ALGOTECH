export type ProjectCategory = 'All' | 'Web Application' | 'AI Integration' | 'Cybersecurity & Tooling';

export interface ProjectScreenshot {
  src: string;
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
  engagementType: string;
  tagline: string;
  description: string;
  challenge: string;
  approach: string;
  relatedService: string;
  architectureHighlights: string[];
  technologies: string[];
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
 * To add new projects, append an object matching `ProjectItem` below.
 */
export const PROJECTS: ProjectItem[] = [
  {
    id: 'notsopedia',
    slug: 'notsopedia',
    name: 'Notsopedia',
    category: 'Web Application',
    categories: ['Web Application', 'AI Integration'],
    engagementType: 'Independent engineering project',
    tagline: 'A multi-subject learning workspace with searchable notes and AI study tools.',
    description:
      'Notsopedia brings community notes, a subject-based library, and study tools into one student workspace. Its public interface exposes an AI Tutor and AI Workspace, alongside the note library.',
    challenge: 'Help students find and organize learning resources across subjects without scattering their study material across separate tools.',
    approach: 'Use a searchable, filterable library as the entry point, with reading, collections, and AI-assisted study views alongside it.',
    relatedService: 'web-application-development',
    architectureHighlights: [
      'Public study hub and multi-subject catalogue with search and subject filters',
      'AI Tutor and AI Workspace 2.0 views, with model output dependent on the deployment and account access',
      'Source implements sign-in, administration, document reading, and PowerPoint export',
      'The live site exposes a web app manifest and registers a service worker',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Express', 'Supabase', 'PptxGenJS'],
    liveUrl: 'https://notsopedia.vercel.app/',
    repoUrl: 'https://github.com/chetanaagle2007-sudo/notsopedia-vercel',
    screenshots: [
      { src: '/images/projects/notsopedia/notsopedia-desktop.webp', width: 1440, height: 1000,
        alt: 'Notsopedia study hub with subject filters and study tools', caption: 'Live guest study hub · Desktop' },
      { src: '/images/projects/notsopedia/notsopedia-mobile.webp', width: 390, height: 844,
        alt: 'Notsopedia study hub with stacked controls at phone width', caption: 'Live guest study hub · Mobile' },
      { src: '/images/projects/notsopedia/notsopedia-workspace.webp', width: 1440, height: 1000,
        alt: 'Notsopedia AI Workspace guest view with an empty conversation', caption: 'Live AI Workspace · Guest view' },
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
    tagline: 'Static-analysis security toolkit and web triage UI for inspecting suspicious PDF structures without execution.',
    description:
      'A Python toolkit with a Streamlit interface for static PDF triage. It inspects PDF structure and indicator patterns without executing embedded content, then presents findings for human review.',
    challenge: 'Help a reviewer decide which suspicious PDF files need deeper investigation while keeping the initial review separate from document execution.',
    approach: 'Inspect document structure, present the resulting indicators in a triage interface, and export findings to a structured report for further review.',
    relatedService: 'custom-software-development',
    architectureHighlights: [
      'Python and pikepdf parse PDF objects and inspect document structure',
      'Heuristics report suspicious indicators, embedded files and extracted network references',
      'The live Streamlit app analyzed a synthetic blank PDF and showed the findings tabs. Source also provides text reports and CLI JSON output',
      'The risk summary supports triage and does not establish whether a file is safe',
    ],
    technologies: ['Python 3', 'pikepdf', 'Streamlit'],
    liveUrl: 'https://pdfmalwareanalysisnew-fbrkbgddzhyv9wkas2kee7.streamlit.app/',
    liveNote: 'The hosted demo may take time to start on Streamlit.',
    repoUrl: 'https://github.com/chetanaagle2007-sudo/PDF_Malware_Analysis_New',
    screenshots: [
      { src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-synthetic-result.webp', width: 1440, height: 800,
        alt: 'Live PDF analysis results for a blank synthetic file, with findings tabs', caption: 'Live results · Synthetic blank PDF' },
      { src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-desktop.webp', width: 1440, height: 670,
        alt: 'Streamlit toolkit upload screen on a desktop', caption: 'Live upload screen · Desktop' },
      { src: '/images/projects/pdf-malware-analysis/pdf-malware-analysis-mobile.webp', width: 390, height: 670,
        alt: 'Streamlit toolkit upload screen on a phone', caption: 'Live upload screen · Mobile' },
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
