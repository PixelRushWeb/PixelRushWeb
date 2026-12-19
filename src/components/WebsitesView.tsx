import { useState } from 'react';
import { Code2, Download, ExternalLink, Globe, Plus, Trash2 } from 'lucide-react';

interface Bookmark {
  id: string;
  name: string;
  url: string;
  category: string;
}

const DEFAULT_BOOKMARKS: Bookmark[] = [
  { id: 'wiki', name: 'Wikipedia', url: 'https://en.wikipedia.org', category: 'Reference' },
  { id: 'scratch', name: 'Scratch', url: 'https://scratch.mit.edu', category: 'Create' },
  { id: 'desmos', name: 'Desmos Calculator', url: 'https://www.desmos.com/calculator', category: 'Tools' },
  { id: 'codepen', name: 'CodePen', url: 'https://codepen.io', category: 'Create' },
  { id: 'khan', name: 'Khan Academy', url: 'https://www.khanacademy.org', category: 'Learn' },
  { id: 'archive', name: 'Internet Archive', url: 'https://archive.org', category: 'Library' },
];

const STARTER_TEMPLATES: Array<{ id: string; label: string; html: string }> = [
  {
    id: 'bio',
    label: 'Neon Bio Card',
    html: `<!doctype html>
<html>
<head>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at top, #2e1065, #090612 65%);
      color: #f5f3ff;
      font-family: system-ui, sans-serif;
    }
    .card {
      max-width: 360px;
      padding: 28px;
      border-radius: 20px;
      border: 2px solid #a855f7;
      background: rgba(20, 12, 36, 0.9);
      text-align: center;
      box-shadow: 0 0 40px rgba(168, 85, 247, 0.25);
    }
    h1 { margin: 0 0 6px; color: #e879f9; }
    p { margin: 0 0 18px; color: #cbd5e1; font-size: 14px; }
    .tag {
      display: inline-block;
      margin: 4px;
      padding: 6px 12px;
      border-radius: 999px;
      background: #f43f5e;
      color: white;
      font-size: 12px;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>Your Gamer Tag</h1>
    <p>Playing PixelRush arcade games, building cool pages, and climbing the leaderboards.</p>
    <span class="tag">Arcade</span>
    <span class="tag">Builder</span>
    <span class="tag">VIP</span>
  </div>
</body>
</html>`,
  },
  {
    id: 'links',
    label: 'Link Hub',
    html: `<!doctype html>
<html>
<head>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      padding: 40px 16px;
      background: #0d0914;
      color: #f8fafc;
      font-family: system-ui, sans-serif;
    }
    main { max-width: 420px; margin: 0 auto; text-align: center; }
    h1 { color: #f43f5e; margin-bottom: 6px; }
    p { color: #94a3b8; margin-bottom: 24px; font-size: 14px; }
    a {
      display: block;
      margin-bottom: 12px;
      padding: 14px 18px;
      border-radius: 12px;
      border: 1px solid #3b2466;
      background: #171026;
      color: #f5f3ff;
      text-decoration: none;
      font-weight: 600;
    }
    a:hover { border-color: #a855f7; }
  </style>
</head>
<body>
  <main>
    <h1>My Links</h1>
    <p>Customize these buttons with your favorite pages.</p>
    <a href="https://en.wikipedia.org" target="_blank">Wikipedia</a>
    <a href="https://scratch.mit.edu" target="_blank">Scratch Studio</a>
    <a href="https://www.desmos.com/calculator" target="_blank">Desmos Calculator</a>
    <a href="https://codepen.io" target="_blank">CodePen Demos</a>
  </main>
</body>
</html>`,
  },
  {
    id: 'quiz',
    label: 'Mini Quiz Card',
    html: `<!doctype html>
<html>
<head>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #100818;
      color: #f8fafc;
      font-family: system-ui, sans-serif;
    }
    section {
      width: min(440px, 90vw);
      padding: 24px;
      border-radius: 16px;
      border: 1px solid #4c1d95;
      background: #1b102d;
    }
    h1 { margin-top: 0; font-size: 20px; color: #c084fc; }
    ul { padding-left: 18px; color: #e2e8f0; line-height: 1.9; }
    .tip {
      margin-top: 16px;
      padding: 10px 12px;
      border-radius: 10px;
      background: rgba(244, 63, 94, 0.16);
      color: #fecdd3;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <section>
    <h1>Arcade Trivia #1</h1>
    <p>Which classic game turns falling tetromino blocks into cleared lines?</p>
    <ul>
      <li>A) Pong</li>
      <li>B) Tetris</li>
      <li>C) Minesweeper</li>
      <li>D) Snake</li>
    </ul>
    <div class="tip">Answer: B) Tetris — edit this card to make your own quiz!</div>
  </section>
</body>
</html>`,
  },
];

const STARTER_HTML = STARTER_TEMPLATES[0].html;

const STORAGE_KEY = 'pixelrush_bookmarks_v1';

function loadBookmarks(): Bookmark[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BOOKMARKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_BOOKMARKS;
  } catch {
    return DEFAULT_BOOKMARKS;
  }
}

export function WebsitesView() {
  const [tab, setTab] = useState<'directory' | 'builder'>('directory');
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => loadBookmarks());
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [htmlCode, setHtmlCode] = useState(STARTER_HTML);

  const saveBookmarks = (next: Bookmark[]) => {
    setBookmarks(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleAddBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanName = name.trim();
    const rawUrl = url.trim();
    if (cleanName.length < 2) {
      setError('Enter a site name.');
      return;
    }
    try {
      const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      const parsed = new URL(normalized);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setError('Only https:// or http:// URLs are allowed.');
        return;
      }
      saveBookmarks([
        {
          id: `${Date.now()}`,
          name: cleanName,
          url: parsed.toString(),
          category: 'Saved',
        },
        ...bookmarks,
      ]);
      setName('');
      setUrl('');
    } catch {
      setError('Enter a valid website address.');
    }
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([htmlCode], { type: 'text/html;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = 'my-pixelrush-site.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Websites
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Save favorite web links or build your own HTML/CSS website live in the sandbox preview.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shrink-0">
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'directory'
                ? 'pr-glow-btn'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            Site Links
          </button>
          <button
            type="button"
            onClick={() => setTab('builder')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'builder'
                ? 'pr-glow-btn'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            Build Website
          </button>
        </div>
      </div>

      {tab === 'directory' ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-secondary)]">
            Direct server-side web proxying is disabled for security. Use these direct bookmarks or switch to <strong className="text-[var(--text-primary)]">Build Website</strong> to create and preview your own HTML/CSS site inside PixelRush.
          </div>

          <form
            onSubmit={handleAddBookmark}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:grid-cols-12"
          >
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Site name"
              aria-label="Site name"
              className="md:col-span-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              aria-label="Site URL"
              className="md:col-span-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="md:col-span-2 pr-glow-btn inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Save
            </button>
            {error && (
              <p className="md:col-span-12 text-xs text-rose-400" role="alert">
                {error}
              </p>
            )}
          </form>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 hover:border-[var(--accent-primary)] transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      {b.name}
                    </h2>
                    {b.category === 'Saved' && (
                      <button
                        type="button"
                        onClick={() => saveBookmarks(bookmarks.filter((item) => item.id !== b.id))}
                        aria-label={`Remove ${b.name}`}
                        className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">{b.category}</p>
                  <p className="mt-2 truncate font-mono text-xs text-[var(--text-secondary)]">
                    {b.url}
                  </p>
                </div>
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:text-[var(--accent-secondary)]"
                >
                  Open site
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Templates:</span>
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setHtmlCode(tpl.html)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 pr-glow-btn rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download HTML
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="border-b border-[var(--border-subtle)] px-4 py-3 text-xs font-semibold text-[var(--text-secondary)]">
                HTML &amp; CSS Editor
              </div>
              <textarea
                value={htmlCode}
                onChange={(e) => setHtmlCode(e.target.value)}
                spellCheck={false}
                aria-label="Website HTML and CSS editor"
                className="h-[460px] w-full resize-none bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="border-b border-[var(--border-subtle)] px-4 py-3 text-xs font-semibold text-[var(--text-secondary)]">
                Live Sandbox Preview
              </div>
              <iframe
                title="Custom website preview"
                sandbox=""
                srcDoc={htmlCode}
                className="h-[460px] w-full border-0 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
