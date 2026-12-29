import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  INDEXNOW_HOST,
  INDEXNOW_KEY_LOCATION,
  mapChangedFilesToPublicUrls,
  parseSitemapUrls,
  sanitizePublicUrls,
  submitIndexNow,
} from './indexnowLib.ts';

function parseArgs(argv) {
  const args = {
    mode: 'changed',
    base: '',
    head: 'HEAD',
    sitemapUrl: `https://${INDEXNOW_HOST}/sitemap.xml`,
    sitemapFile: '',
    submit: false,
    waitCloudflareSha: '',
    maxWaitSeconds: 240,
  };

  for (const raw of argv) {
    if (raw === '--submit') {
      args.submit = true;
    } else if (raw === '--dry-run') {
      args.submit = false;
    } else if (raw.startsWith('--mode=')) {
      const value = raw.slice('--mode='.length);
      if (value === 'all' || value === 'changed') args.mode = value;
      else throw new Error(`Invalid --mode value: ${value}. Use "changed" or "all".`);
    } else if (raw.startsWith('--base=')) {
      args.base = raw.slice('--base='.length);
    } else if (raw.startsWith('--head=')) {
      args.head = raw.slice('--head='.length);
    } else if (raw.startsWith('--sitemap-url=')) {
      args.sitemapUrl = raw.slice('--sitemap-url='.length);
    } else if (raw.startsWith('--sitemap-file=')) {
      args.sitemapFile = raw.slice('--sitemap-file='.length);
    } else if (raw.startsWith('--wait-cloudflare-sha=')) {
      args.waitCloudflareSha = raw.slice('--wait-cloudflare-sha='.length);
    } else if (raw.startsWith('--max-wait-seconds=')) {
      const num = Number(raw.slice('--max-wait-seconds='.length));
      if (Number.isFinite(num) && num > 0) args.maxWaitSeconds = num;
    } else {
      throw new Error(`Unknown argument: ${raw}`);
    }
  }
  return args;
}

function logEvent(event, details = {}) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), event, ...details }));
}

function isZeroSha(sha) {
  return !sha || /^0+$/.test(sha);
}

function readGitChangedFiles(base, head) {
  if (isZeroSha(base)) return [];
  const out = execFileSync('git', ['diff', '--name-only', `${base}..${head}`], {
    encoding: 'utf8',
  });
  return out
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function extractServiceSlugs(source) {
  const slugs = new Set();
  const re = /slug:\s*'([a-z0-9-]+)'/g;
  let match;
  while ((match = re.exec(source)) !== null) {
    slugs.add(match[1]);
  }
  return slugs;
}

function extractPublicStaticPaths(source) {
  const paths = new Set();
  const re = /'(\/(?:[a-z0-9-]+)?)':\s*\(\)\s*=>\s*import\(/g;
  let match;
  while ((match = re.exec(source)) !== null) {
    paths.add(match[1]);
  }
  return paths;
}

function readGitFile(ref, filePath) {
  try {
    return execFileSync('git', ['show', `${ref}:${filePath}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
}

function detectRemovedPublicUrls(base, head) {
  if (isZeroSha(base)) return [];
  const removed = [];
  const origin = `https://${INDEXNOW_HOST}`;

  const oldServices = readGitFile(base, 'src/data/services.ts');
  const newServices = readGitFile(head, 'src/data/services.ts');
  if (oldServices && newServices) {
    const oldSlugs = extractServiceSlugs(oldServices);
    const newSlugs = extractServiceSlugs(newServices);
    for (const slug of oldSlugs) {
      if (!newSlugs.has(slug)) removed.push(`${origin}/services/${slug}`);
    }
  }

  const oldRoutes = readGitFile(base, 'src/data/publicRoutes.ts');
  const newRoutes = readGitFile(head, 'src/data/publicRoutes.ts');
  if (oldRoutes && newRoutes) {
    const oldPaths = extractPublicStaticPaths(oldRoutes);
    const newPaths = extractPublicStaticPaths(newRoutes);
    for (const p of oldPaths) {
      if (!newPaths.has(p)) removed.push(`${origin}${p}`);
    }
  }

  return removed;
}

async function loadCanonicalSitemapUrls(args) {
  if (args.sitemapFile) {
    const xml = readFileSync(args.sitemapFile, 'utf8');
    return parseSitemapUrls(xml);
  }

  try {
    const response = await fetch(args.sitemapUrl, {
      method: 'GET',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (response.ok) {
      const xml = await response.text();
      return parseSitemapUrls(xml);
    }
    if (args.submit) {
      throw new Error(`Failed to fetch sitemap ${args.sitemapUrl}: HTTP ${response.status}`);
    }
  } catch (error) {
    if (args.submit) throw error;
  }

  const localSitemap = path.join(process.cwd(), 'dist', 'sitemap.xml');
  if (existsSync(localSitemap)) {
    return parseSitemapUrls(readFileSync(localSitemap, 'utf8'));
  }

  throw new Error('Unable to load sitemap.xml from live URL or local dist/sitemap.xml.');
}

async function waitForCloudflarePagesCheck(sha, maxWaitSeconds) {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token) {
    throw new Error('GITHUB_REPOSITORY and GITHUB_TOKEN are required for --wait-cloudflare-sha.');
  }

  const apiUrl = `https://api.github.com/repos/${repo}/commits/${sha}/check-runs`;
  const deadline = Date.now() + maxWaitSeconds * 1000;

  while (Date.now() < deadline) {
    const response = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    if (!response.ok) {
      throw new Error(`GitHub check-runs lookup failed: HTTP ${response.status}`);
    }
    const data = await response.json();
    const cfCheck = (data.check_runs || []).find(
      (run) =>
        run.name === 'Cloudflare Pages' &&
        run.app?.slug === 'cloudflare-workers-and-pages',
    );

    if (cfCheck && cfCheck.status === 'completed') {
      logEvent('cloudflare_pages_check_completed', {
        sha: sha.slice(0, 7),
        conclusion: cfCheck.conclusion,
      });
      if (cfCheck.conclusion !== 'success') {
        throw new Error(
          `Cloudflare Pages deployment check concluded with "${cfCheck.conclusion}"; aborting IndexNow.`,
        );
      }
      return;
    }

    logEvent('waiting_for_cloudflare_pages', {
      sha: sha.slice(0, 7),
      status: cfCheck ? cfCheck.status : 'not_started',
    });
    await new Promise((resolve) => setTimeout(resolve, 10_000));
  }

  throw new Error(
    `Timed out after ${maxWaitSeconds}s waiting for Cloudflare Pages deployment on ${sha.slice(0, 7)}.`,
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dryRun = !args.submit;

  if (args.waitCloudflareSha && args.submit) {
    await waitForCloudflarePagesCheck(args.waitCloudflareSha, args.maxWaitSeconds);
  }

  const rawSitemapUrls = await loadCanonicalSitemapUrls(args);
  const { validUrls: canonicalUrls, rejectedUrls: sitemapRejected } =
    sanitizePublicUrls(rawSitemapUrls, INDEXNOW_HOST);

  let targetUrls = [];
  if (args.mode === 'all') {
    targetUrls = canonicalUrls;
  } else {
    const changedFiles = readGitChangedFiles(args.base, args.head);
    const removedUrls = detectRemovedPublicUrls(args.base, args.head);
    targetUrls = mapChangedFilesToPublicUrls(changedFiles, canonicalUrls, removedUrls, INDEXNOW_HOST);
    logEvent('indexnow_diff_resolved', {
      changedFilesCount: changedFiles.length,
      removedPublicUrlsCount: removedUrls.length,
      candidateUrlsCount: targetUrls.length,
    });
  }

  const result = await submitIndexNow({
    urls: targetUrls,
    dryRun,
    verifyKey: args.submit,
    keyRetries: 5,
    keyRetryDelayMs: 3000,
  });

  logEvent('indexnow_result', {
    mode: args.mode,
    dryRun,
    outcome: result.outcome,
    status: result.status ?? null,
    code: result.code ?? null,
    message: result.message,
    keyLocation: INDEXNOW_KEY_LOCATION,
    submittedCount: result.submittedCount,
    candidateCount: result.urlList.length,
    rejectedCount: result.rejectedUrls.length + sitemapRejected.length,
    attempts: result.attempts,
    keyCheckOk: result.keyCheck?.ok ?? null,
    keyCheckStatus: result.keyCheck?.status ?? null,
    urlList: result.urlList,
  });

  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  logEvent('indexnow_fatal_error', {
    message: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
