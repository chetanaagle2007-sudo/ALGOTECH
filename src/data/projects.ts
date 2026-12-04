export type ProjectCategory = 'All' | 'Web Application' | 'AI Integration' | 'Cybersecurity & Tooling';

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
  /** Optional public demonstration URL (set only when verified live and publicly accessible). */
  liveUrl?: string;
  /** Optional public source repository URL (set only when verified public). */
  repoUrl?: string;
  /** Optional verified screenshot path inside `/public` (omit when no screenshot asset exists). */
  screenshotUrl?: string;
  previewTheme: 'emerald' | 'cyan';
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
    tagline: 'Interactive RDBMS & database revision web platform with simulators, flashcards, and AI study assistance.',
    description:
      'An interactive RDBMS and database revision system built with a React, TypeScript, and Express architecture. Designed to help students practice database concepts through structured study notes, interactive code/SQL simulators, flashcards, mock exam graders, custom uploaded study materials, offline PWA caching, and server-side AI-assisted study workflows with resilient fallback handling.',
    challenge: 'Give students a way to practise database concepts as they study and keep core material available when connectivity is limited.',
    approach: 'Pair structured modules with hands-on simulators and flashcards. Cache study material offline and run AI assistance through the server with a fallback.',
    relatedService: 'web-application-development',
    architectureHighlights: [
      'Full-stack TypeScript frontend (Vite + React + Tailwind CSS) paired with an Express API server',
      'Server-side AI integration (Gemini / MIND-AI endpoints) with explicit auth checks and graceful outage fallback',
      'Offline-ready Progressive Web App (PWA) service worker lifecycle and update management',
      'Supabase data integration with structured study modules, flashcards, and assessment workflows',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'Supabase', 'Gemini API', 'PWA'],
    previewTheme: 'emerald',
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
      'A static-analysis cybersecurity toolkit and interactive Streamlit interface modeled on SOC and Incident Response triage workflows. Inspects PDF documents safely without rendering or executing embedded payloads—parsing PDF objects via pikepdf, scanning for suspicious action keywords (/JavaScript, /OpenAction, /Launch, /EmbeddedFile, /AA, /RichMedia), detecting JavaScript obfuscation patterns, extracting embedded URL/IP indicators and known CVE signatures, and generating structured JSON/CLI reports with a 0–100 risk score.',
    challenge: 'Help a reviewer decide which suspicious PDF files need deeper investigation while keeping the initial review separate from document execution.',
    approach: 'Inspect document structure, present the resulting indicators in a triage interface, and export findings to a structured report for further review.',
    relatedService: 'custom-software-development',
    architectureHighlights: [
      'Zero-execution static PDF object and stream inspection using Python 3 and pikepdf',
      'Automated detection of auto-run actions, embedded files, and JS obfuscation patterns (eval, unescape, atob, String.fromCharCode)',
      'IOC extraction (embedded URLs and IP addresses) plus known PDF exploit signature matching',
      '0–100 Risk Scoring Engine (Low / Medium / High / Critical) with CLI, JSON export, and Streamlit web interface',
    ],
    technologies: ['Python 3', 'pikepdf', 'Streamlit', 'Static Analysis', 'CLI', 'JSON Reporting'],
    previewTheme: 'cyan',
    featured: true,
  },
];

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'All',
  'Web Application',
  'AI Integration',
  'Cybersecurity & Tooling',
];
