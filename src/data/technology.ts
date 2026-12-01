export interface TechItem {
  name: string;
  role: string;
}

export interface TechCategory {
  id: string;
  title: string;
  description: string;
  items: TechItem[];
}

export const TECHNOLOGY_CATEGORIES: TechCategory[] = [
  {
    id: 'frontend',
    title: 'Frontend',
    description:
      'Accessible, responsive, type-safe user interfaces engineered for speed and clarity across every viewport.',
    items: [
      { name: 'HTML', role: 'Semantic document structure and accessible landmarks' },
      { name: 'CSS', role: 'Responsive layouts, fluid typography, and Tailwind utility systems' },
      { name: 'JavaScript', role: 'Standards-compliant browser interactivity and Web APIs' },
      { name: 'TypeScript', role: 'End-to-end static type safety for maintainable codebases' },
      { name: 'React', role: 'Component-driven interfaces with predictable state management' },
      { name: 'Next.js', role: 'Server-rendered and hybrid web applications where SSR/SEO is required' },
    ],
  },
  {
    id: 'backend',
    title: 'Backend',
    description:
      'Structured server architectures, input validation, and clean API contracts powering business logic.',
    items: [
      { name: 'Node.js', role: 'Event-driven runtime for scalable web services and tooling' },
      { name: 'Express', role: 'Lightweight HTTP API routing, middleware, and server orchestration' },
      { name: 'Python', role: 'Data processing, security analysis tooling, automation, and AI backends' },
      { name: 'REST APIs', role: 'Well-documented, versioned HTTP endpoints with strict validation' },
    ],
  },
  {
    id: 'database',
    title: 'Database',
    description:
      'Reliable relational and document persistence tailored to data integrity, query speed, and security.',
    items: [
      { name: 'PostgreSQL', role: 'ACID-compliant relational modeling, indexing, and complex queries' },
      { name: 'Supabase', role: 'Managed Postgres, auth, storage, and row-level security workflows' },
      { name: 'MySQL', role: 'Proven relational storage for transactional web applications' },
      { name: 'MongoDB', role: 'Flexible document storage for evolving or semi-structured schemas' },
    ],
  },
  {
    id: 'mobile',
    title: 'Mobile',
    description:
      'Cross-platform mobile development delivering consistent experiences on both Android and iOS.',
    items: [
      { name: 'React Native', role: 'Shared TypeScript/React mobile architecture for Android and iOS' },
      { name: 'Flutter', role: 'Compiled cross-platform interfaces with responsive native rendering' },
    ],
  },
  {
    id: 'ai',
    title: 'AI',
    description:
      'Practical intelligence integrated responsibly with server-side controls and resilient fallback logic.',
    items: [
      { name: 'Python', role: 'Pipeline scripting, preprocessing, parsing, and evaluation logic' },
      { name: 'AI APIs', role: 'Server-mediated LLM integrations for assistants and content workflows' },
      { name: 'Automation tools', role: 'Webhook orchestration, scheduled workflows, and task automation' },
    ],
  },
  {
    id: 'cloud-development',
    title: 'Cloud & Development',
    description:
      'Version control, containerization, automated checks, and reliable cloud delivery practices.',
    items: [
      { name: 'Git', role: 'Clean branching, traceable history, and disciplined code reviews' },
      { name: 'GitHub', role: 'Collaborative repository hosting, pull requests, and workflow checks' },
      { name: 'Docker', role: 'Reproducible containerized runtime environments across dev and production' },
      { name: 'Cloud platforms', role: 'Edge hosting, serverless functions, and managed infrastructure' },
      { name: 'CI/CD', role: 'Automated linting, typechecking, builds, and controlled deployments' },
    ],
  },
];
