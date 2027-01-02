import type { PortfolioProject, ResumeContent, WebsiteData } from '../../core/models/types';
import { FONT_STACK } from '../../features/resume-studio/fonts';
import { collectFontFaces, facesToFileCss } from '../exports/fontEmbed';
import { parseInline, hrefOf } from '../../core/richtext/inline';
import { webLayout, isRichTemplate } from './templates';

// ---------------------------------------------------------------------------
// Static website generator. Produces real, crawlable, semantic HTML plus a
// stylesheet, a tiny progressive-enhancement script, SEO files and a README.
// The in-app preview renders the SAME markup inline (data-URL images, inlined
// CSS/JS), so what you preview is what you export. Nothing here needs a server.
// ---------------------------------------------------------------------------

export function esc(s: string): string {
  return (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function href(url: string): string {
  const u = url.trim();
  if (!u) return '';
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

// HTML-escape, then apply inline markup (**bold**, *italic*, [label](url)).
export function escInline(s: string): string {
  return parseInline(s).map((t) => {
    const safe = esc(t.text);
    if (t.type === 'bold') return `<strong>${safe}</strong>`;
    if (t.type === 'italic') return `<em>${safe}</em>`;
    if (t.type === 'link') return `<a href="${esc(hrefOf(t.url))}" target="_blank" rel="noopener">${safe}</a>`;
    return safe;
  }).join('');
}

function faviconSvg(ch: string, accent: string): string {
  const c = esc((ch || '•').slice(0, 2));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${esc(accent)}"/><text x="50%" y="52%" dy=".35em" font-family="system-ui,sans-serif" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">${c}</text></svg>`;
}

function dataUri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// --- CSS ----------------------------------------------------------------
export function buildCss(data: WebsiteData): string {
  const t = data.theme;
  const font = FONT_STACK[t.font];
  const bg = t.dark ? '#0b1120' : '#ffffff';
  const surface = t.dark ? '#131c2e' : '#f8fafc';
  const text = t.dark ? '#e9eef6' : '#1a2230';
  const soft = t.dark ? '#9fb0c7' : '#55617a';
  const border = t.dark ? '#273449' : '#e2e8f0';
  return `:root{--accent:${t.accent};--bg:${bg};--surface:${surface};--text:${text};--soft:${soft};--border:${border}}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:${font};background:var(--bg);color:var(--text);line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:var(--accent)}
img{max-width:100%;display:block}
.wrap{max-width:860px;margin:0 auto;padding:0 20px}
.site-nav{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--border)}
.site-nav .wrap{display:flex;align-items:center;gap:16px;height:58px}
.site-nav strong{font-weight:800}
.site-nav .links{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap}
.site-nav a{color:var(--soft);text-decoration:none;font-weight:600;font-size:14px;padding:6px 10px;border-radius:7px}
.site-nav a:hover{color:var(--text);background:var(--surface)}
.hero{padding:72px 0 40px}
.hero-avatar{width:112px;height:112px;border-radius:50%;object-fit:cover;margin:0 0 18px;border:3px solid var(--surface);box-shadow:0 4px 16px rgba(0,0,0,.12)}
.lay-sidebar .hero-avatar{width:96px}
.hero h1{font-size:clamp(28px,5vw,46px);line-height:1.1;letter-spacing:-.02em;margin:0 0 12px}
.hero .tagline{font-size:clamp(16px,2.4vw,20px);color:var(--soft);margin:0 0 18px;max-width:40ch}
.hero .contact{display:flex;flex-wrap:wrap;gap:10px 16px;font-size:14px}
.hero .contact a,.hero .contact span{color:var(--soft);text-decoration:none}
section{padding:36px 0;border-top:1px solid var(--border)}
section h2{font-size:14px;text-transform:uppercase;letter-spacing:.12em;color:var(--accent);margin:0 0 18px}
.item{margin-bottom:20px}
.item h3{margin:0;font-size:17px}
.item .meta{color:var(--soft);font-size:14px;margin:2px 0 6px}
.item ul{margin:6px 0 0;padding-left:20px}
.skills-grid{display:flex;flex-wrap:wrap;gap:8px}
.tag{background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:4px 12px;font-size:13px;font-weight:600}
.skillgroup{margin-bottom:10px}
.skillgroup b{display:block;margin-bottom:5px;font-size:14px}
.projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;margin:10px 0 2px}
.card .gallery img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px;border:1px solid var(--border);margin:0}
.js .card .gallery img{cursor:zoom-in;transition:transform .15s ease,filter .15s ease}
.js .card .gallery img:hover,.js .card .gallery img:focus-visible{transform:scale(1.04);filter:brightness(1.05);outline:2px solid var(--accent);outline-offset:1px}
.lb{position:fixed;inset:0;z-index:999;display:none;align-items:center;justify-content:center;background:rgba(9,11,18,.9);padding:24px}
.lb.open{display:flex}
.lb-fig{position:relative;margin:0;display:flex;align-items:center;justify-content:center}
.lb img{max-width:92vw;max-height:84vh;border-radius:8px;box-shadow:0 24px 70px rgba(0,0,0,.55);object-fit:contain;background:#fff}
.lb-btn{position:absolute;background:rgba(255,255,255,.14);color:#fff;border:0;width:46px;height:46px;border-radius:50%;font-size:24px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}
.lb-btn:hover{background:rgba(255,255,255,.26)}
.lb-close{top:18px;right:18px}
.lb-prev{left:18px;top:50%;transform:translateY(-50%)}
.lb-next{right:18px;top:50%;transform:translateY(-50%)}
.lb-count{position:absolute;bottom:20px;left:50%;transform:translateX(-50%);color:#fff;font-size:13px;letter-spacing:.02em;opacity:.85}
.lb[data-single="1"] .lb-prev,.lb[data-single="1"] .lb-next,.lb[data-single="1"] .lb-count{display:none}
@media(max-width:560px){.lb-prev{left:6px}.lb-next{right:6px}.lb-btn{width:40px;height:40px;font-size:20px}}
@media(prefers-reduced-motion:reduce){.js .card .gallery img{transition:none}}
.card{background:var(--surface);border:1px solid var(--border);border-radius:12px;overflow:hidden}
.card img{aspect-ratio:16/9;object-fit:cover;width:100%}
.card .body{padding:14px}
.card h3{margin:0 0 4px;font-size:16px}
.card .summary{color:var(--soft);font-size:14px;margin:0 0 8px}
.card .tags{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.card .links{display:flex;gap:12px;font-size:13px;font-weight:600}
footer{border-top:1px solid var(--border);padding:28px 0;color:var(--soft);font-size:14px}
.lay-sidebar .layout{display:grid;grid-template-columns:260px 1fr;gap:0;max-width:1100px;margin:0 auto}
.lay-sidebar .side{position:sticky;top:0;align-self:start;height:100dvh;padding:40px 24px;background:var(--surface);border-right:1px solid var(--border);display:flex;flex-direction:column;gap:14px}
.lay-sidebar .side h1{font-size:26px;margin:0}
.lay-sidebar .side nav{display:flex;flex-direction:column;gap:2px;margin-top:10px}
.lay-sidebar .side nav a{color:var(--soft);text-decoration:none;font-weight:600;padding:6px 0}
.lay-sidebar .main{padding:0 28px}
.lay-sidebar .hero{padding:48px 0 24px}
.lay-sidebar .site-nav{display:none}
.site-minimal .hero{padding:96px 0 40px}
.site-minimal section h2{color:var(--soft)}
/* Aurora — gradient hero banner */
.site-aurora .hero{background:linear-gradient(135deg,var(--accent),color-mix(in srgb,var(--accent) 45%,#000));color:#fff;padding:84px 0 56px;margin-bottom:8px}
.site-aurora .hero h1,.site-aurora .hero .tagline{color:#fff}
.site-aurora .hero .contact a,.site-aurora .hero .contact span{color:rgba(255,255,255,.9)}
.site-aurora .hero-avatar{border-color:rgba(255,255,255,.6)}
.site-aurora section h2{color:var(--accent)}
/* Cards — sections as elevated cards */
.site-cards{background:var(--surface)}
.site-cards section{background:var(--bg);border:1px solid var(--border);border-radius:14px;margin:18px auto;max-width:860px;box-shadow:0 1px 3px rgba(0,0,0,.05)}
.site-cards section>.wrap{padding-top:28px;padding-bottom:28px}
.site-cards .hero{background:transparent}
/* Terminal — dark monospace developer look */
.site-terminal{background:#0b1020;color:#cbd5e1;font-family:var(--mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace)}
.site-terminal .site-nav{background:rgba(11,16,32,.85);border-bottom-color:#1e293b}
.site-terminal .hero h1{color:#f8fafc}
.site-terminal section{border-top-color:#1e293b}
.site-terminal section h2{color:var(--accent);letter-spacing:0}
.site-terminal section h2::before{content:'// '}
.site-terminal .tag{background:#131c2e;border-color:#334155;color:#cbd5e1}
.site-terminal .card{background:#131c2e;border-color:#334155}
/* Editorial — serif magazine */
.site-editorial{font-family:Georgia,'Times New Roman',serif}
.site-editorial .hero{padding:72px 0 36px;border-bottom:3px double var(--text)}
.site-editorial .hero h1{font-weight:600;letter-spacing:-.01em}
.site-editorial section h2{font-family:Georgia,serif;text-transform:none;letter-spacing:0;color:var(--text);border-bottom:1px solid var(--border);padding-bottom:6px}
/* Dark sidebar */
.site-aside .side{background:#0f172a;border-right-color:#0f172a;color:#e2e8f0}
.site-aside .side h1{color:#fff}
.site-aside .side nav a{color:#94a3b8}
.site-aside .side nav a:hover,.site-aside .side .contact a{color:#fff}
@media(max-width:720px){.lay-sidebar .layout{grid-template-columns:1fr}.lay-sidebar .side{position:static;height:auto;border-right:none;border-bottom:1px solid var(--border)}.lay-sidebar .site-nav{display:block}}
${richCss()}
${motionCss(t)}`;
}

// Rich portfolio templates: a shared full-width landing system (hero, stats,
// skill bars, services, process timeline, testimonials) plus five colour skins.
function richCss(): string {
  return `.rich .wrap{max-width:1140px}
.rich .site-nav .wrap{height:66px}
.rich .nav-cta{margin-left:14px;background:var(--accent);color:#fff;font-weight:700;font-size:13px;padding:9px 16px;border-radius:10px;text-decoration:none;white-space:nowrap}
.rich .rhero{padding:56px 0 52px;border-top:0}
.rich .rhero-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:44px;align-items:center}
.rich .eyebrow{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);padding:5px 12px;border-radius:999px;margin-bottom:18px}
.rich .rhero h1{font-size:clamp(34px,5.2vw,58px);line-height:1.04;letter-spacing:-.025em;margin:0 0 14px}
.rich .rhero .tagline{font-size:clamp(17px,2.4vw,22px);max-width:26ch;margin:0 0 16px}
.rich .rhero-about{color:var(--soft);max-width:50ch;margin:0 0 24px;font-size:15px}
.rich .rhero-cta{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:22px}
.rbtn{display:inline-flex;align-items:center;gap:6px;padding:12px 22px;border-radius:12px;font-weight:700;font-size:14px;text-decoration:none;border:1px solid transparent;transition:transform .15s ease,box-shadow .15s ease}
.rbtn-primary{background:var(--accent);color:#fff;box-shadow:0 8px 22px -8px color-mix(in srgb,var(--accent) 80%,transparent)}
.rbtn-ghost{background:transparent;color:var(--text);border-color:var(--border)}
.js .rbtn:hover{transform:translateY(-2px)}
.rich .rhero-chips{display:flex;flex-wrap:wrap;gap:8px}
.rich .rhero-chips span{font-size:12.5px;font-weight:600;color:var(--soft);background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:5px 12px}
.rich .rhero-media{position:relative;display:flex;align-items:center;justify-content:center;min-height:320px}
.rich .rhero-orb{position:absolute;width:min(70%,340px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--accent) 75%,transparent),transparent 70%);filter:blur(6px);opacity:.75;z-index:0}
.rich .rhero-photo-wrap{position:relative;z-index:1}
.rich .rhero-photo{width:clamp(220px,28vw,320px);aspect-ratio:1;object-fit:cover;border-radius:26px;border:1px solid var(--border);box-shadow:0 30px 70px -28px rgba(0,0,0,.55)}
.rich .rhero-photo-ph{display:grid;place-items:center;font-size:88px;font-weight:800;color:#fff;background:linear-gradient(145deg,var(--accent),color-mix(in srgb,var(--accent) 40%,#000))}
.rich .rhero-code{position:absolute;right:-6px;bottom:6px;z-index:2;background:#0c1122;border:1px solid #273449;border-radius:12px;padding:10px 14px 12px;box-shadow:0 20px 40px -16px rgba(0,0,0,.6);max-width:min(88%,250px);overflow:hidden}
.rich .rhero-code-bar{display:flex;gap:5px;margin-bottom:8px}
.rich .rhero-code-bar span{width:9px;height:9px;border-radius:50%;background:#394a63}
.rich .rhero-code pre{margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.5;color:#cbd5e1;white-space:pre}
.rich .rhero-code em{color:var(--accent);font-style:normal}
.rich .rhero-code i{color:#7dd3fc;font-style:normal}
.rich .rhero-badge{position:absolute;right:0;top:18px;z-index:2;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:12px 18px;text-align:center;box-shadow:0 16px 36px -18px rgba(0,0,0,.4)}
.rich .rhero-badge b{display:block;font-size:26px;font-weight:800;color:var(--accent)}
.rich .rhero-badge span{font-size:12px;color:var(--soft)}
.rich section{border-top:0;padding:44px 0}
.rich section>.wrap>h2{text-align:center;text-transform:none;letter-spacing:-.01em;font-size:clamp(23px,3vw,32px);color:var(--text);margin:0 0 30px}
.rich section>.wrap>h2::after{content:'';display:block;width:54px;height:3px;background:var(--accent);border-radius:2px;margin:12px auto 0}
.rich .stats-sec{padding:6px 0 26px}
.rich .stat-strip{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.rich .stat{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:22px 16px;text-align:center}
.rich .stat b{display:block;font-size:clamp(24px,3vw,32px);font-weight:800;color:var(--accent);line-height:1}
.rich .stat span{display:block;margin-top:6px;font-size:13px;color:var(--soft)}
.rich .bars{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:16px 30px;max-width:920px;margin:0 auto}
.rich .bar-top{display:flex;justify-content:space-between;font-size:13.5px;font-weight:600;margin-bottom:7px}
.rich .bar-pct{color:var(--accent)}
.rich .bar-track{height:8px;background:var(--surface);border:1px solid var(--border);border-radius:99px;overflow:hidden}
.rich .bar-track i{display:block;height:100%;background:linear-gradient(90deg,color-mix(in srgb,var(--accent) 60%,transparent),var(--accent));border-radius:99px}
.rich .svc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.rich .svc{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:24px}
.rich .svc h3{margin:0 0 8px;font-size:17px}
.rich .svc p{margin:0;color:var(--soft);font-size:14px;line-height:1.55}
.rich .proc{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:20px}
.rich .proc-step{display:flex;gap:14px;align-items:flex-start}
.rich .proc-n{font-size:22px;font-weight:800;color:var(--accent);opacity:.55;line-height:1}
.rich .proc-step h3{margin:0 0 5px;font-size:16px}
.rich .proc-step p{margin:0;color:var(--soft);font-size:13.5px;line-height:1.5}
.rich .quote-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px}
.rich .quote{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:24px;margin:0}
.rich .quote blockquote{margin:0 0 16px;font-size:15px;line-height:1.6}
.rich .quote blockquote::before{content:'“';color:var(--accent);font-size:26px;font-weight:800;margin-right:2px}
.rich .quote figcaption b{display:block;font-size:14px}
.rich .quote figcaption span{color:var(--soft);font-size:13px}
.rich .projects{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}
.rich #contact .wrap{text-align:center}
.rich #contact .contact{justify-content:center}
@media(max-width:820px){.rich .rhero-grid{grid-template-columns:1fr;gap:28px}.rich .rhero-media{order:-1}.rich .stat-strip{grid-template-columns:repeat(2,1fr)}.rich .nav-cta{display:none}}
/* Devfolio — dark violet developer landing */
.site-devfolio{background:radial-gradient(1100px 520px at 78% -8%,color-mix(in srgb,var(--accent) 26%,transparent),transparent),#0a0a14}
.site-devfolio .site-nav{background:rgba(10,10,20,.78);border-bottom-color:#20203a}
.site-devfolio .stat,.site-devfolio .svc,.site-devfolio .quote,.site-devfolio .bar-track,.site-devfolio .rhero-chips span,.site-devfolio .card{background:#11112099;border-color:#262647}
/* Nebula — deep teal glowing cards */
.site-nebula{background:radial-gradient(900px 500px at 50% -10%,color-mix(in srgb,var(--accent) 20%,transparent),transparent),#04141a}
.site-nebula .site-nav{background:rgba(4,20,26,.8);border-bottom-color:#0d3440}
.site-nebula .stat,.site-nebula .svc,.site-nebula .quote,.site-nebula .card,.site-nebula .rhero-chips span{background:#07242d99;border-color:#0e4754;box-shadow:inset 0 1px 0 color-mix(in srgb,var(--accent) 16%,transparent)}
.site-nebula .rhero-photo,.site-nebula .stat{box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 22%,transparent),0 24px 60px -30px color-mix(in srgb,var(--accent) 70%,transparent)}
/* Cosmos — purple space gradient */
.site-cosmos{background:radial-gradient(1000px 600px at 20% -10%,#3b1d6e,transparent),radial-gradient(900px 500px at 90% 10%,#6d28d9,transparent),#0c0820}
.site-cosmos .site-nav{background:rgba(12,8,32,.74);border-bottom-color:#2a2150}
.site-cosmos .stat,.site-cosmos .svc,.site-cosmos .quote,.site-cosmos .card,.site-cosmos .bar-track,.site-cosmos .rhero-chips span{background:#191036aa;border-color:#342a5e}
.site-cosmos .rbtn-primary{background:linear-gradient(90deg,#a855f7,#6366f1)}
/* Lumen — light glassmorphism */
.site-lumen{background:linear-gradient(160deg,#eef0fb,#f7f5ff 40%,#fdf2f8)}
.site-lumen .site-nav{background:rgba(255,255,255,.6);border-bottom-color:rgba(120,120,160,.18);backdrop-filter:blur(14px)}
.site-lumen .stat,.site-lumen .svc,.site-lumen .quote,.site-lumen .card,.site-lumen .rhero-badge{background:rgba(255,255,255,.55);border-color:rgba(130,130,170,.22);backdrop-filter:blur(12px);box-shadow:0 10px 30px -18px rgba(60,50,120,.4)}
.site-lumen .bar-track{background:rgba(255,255,255,.6);border-color:rgba(130,130,170,.22)}
.site-lumen .rhero-photo{border-radius:28px;box-shadow:0 30px 70px -24px rgba(80,70,160,.45)}
/* Onyx — minimal near-black, one accent */
.site-onyx{background:#0a0a0b}
.site-onyx .site-nav{background:rgba(10,10,11,.82);border-bottom-color:#1c1c20}
.site-onyx .stat,.site-onyx .svc,.site-onyx .quote,.site-onyx .card,.site-onyx .bar-track,.site-onyx .rhero-chips span{background:#131315;border-color:#232327}
.site-onyx section>.wrap>h2::after{width:40px}`;
}

// Premium motion presets. Reveal styles only apply once the script adds `.js`
// to <body>, so the site is fully visible with JavaScript disabled, and all
// motion is gated behind prefers-reduced-motion for accessibility.
function motionCss(t: WebsiteData['theme']): string {
  const m = t.motion ?? 'subtle';
  if (m === 'none') return '';
  const dist = m === 'dynamic' ? 26 : 14;
  const dur = m === 'dynamic' ? '.7s' : '.5s';
  return `@media(prefers-reduced-motion:no-preference){`
    + `.js [data-reveal]{opacity:0;transform:translateY(${dist}px);transition:opacity ${dur} ease,transform ${dur} cubic-bezier(.2,.7,.2,1)}`
    + `.js [data-reveal].is-visible{opacity:1;transform:none}`
    + `.card{transition:transform .25s ease,box-shadow .25s ease}`
    + `.card:hover{transform:translateY(-4px);box-shadow:0 12px 30px rgba(0,0,0,.14)}`
    + (m === 'dynamic'
      ? `.hero h1{animation:cs-rise .8s cubic-bezier(.2,.7,.2,1) both}@keyframes cs-rise{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}`
        + `.tag{transition:transform .2s ease,background .2s ease}.tag:hover{transform:translateY(-2px);background:var(--accent);color:#fff}`
        + `.site-nav a{transition:color .2s,background .2s}`
      : '')
    + `}`;
}

// --- Script (progressive enhancement only) ------------------------------
export function buildScript(): string {
  return `document.body.classList.add('js');`
    + `document.querySelectorAll('.site-nav a[href^="#"]').forEach(function(a){a.addEventListener('click',function(e){var el=document.querySelector(a.getAttribute('href'));if(el){e.preventDefault();el.scrollIntoView({behavior:'smooth'});}});});`
    + `var rv=document.querySelectorAll('[data-reveal]');`
    + `if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('is-visible');io.unobserve(en.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:0.06});rv.forEach(function(el){io.observe(el);});}`
    + `else{rv.forEach(function(el){el.classList.add('is-visible');});}`
    // Gallery lightbox — click/Enter a thumbnail to view it large, with
    // prev/next within that project's gallery. Progressive enhancement only.
    + `(function(){var thumbs=[].slice.call(document.querySelectorAll('.gallery img'));if(!thumbs.length)return;`
    + `var ov=document.createElement('div');ov.className='lb';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Image viewer');`
    + `ov.innerHTML='<button class="lb-btn lb-prev" aria-label="Previous image">\\u2039</button><figure class="lb-fig"><img alt=""></figure><button class="lb-btn lb-next" aria-label="Next image">\\u203A</button><button class="lb-btn lb-close" aria-label="Close">\\u00D7</button><div class="lb-count" aria-live="polite"></div>';`
    + `document.body.appendChild(ov);var big=ov.querySelector('img'),count=ov.querySelector('.lb-count'),list=[],i=0,opener=null;`
    + `function show(n){i=(n+list.length)%list.length;var s=list[i];big.src=s.currentSrc||s.src;big.alt=s.alt||'';count.textContent=(i+1)+' / '+list.length;}`
    + `function open(group,idx,el){list=group;opener=el;ov.setAttribute('data-single',group.length<2?'1':'0');show(idx);ov.classList.add('open');document.body.style.overflow='hidden';ov.querySelector('.lb-close').focus();}`
    + `function close(){ov.classList.remove('open');document.body.style.overflow='';if(opener)opener.focus();}`
    + `thumbs.forEach(function(im){im.setAttribute('tabindex','0');im.setAttribute('role','button');if(!im.getAttribute('aria-label'))im.setAttribute('aria-label','View image');`
    + `var group=[].slice.call(im.closest('.gallery').querySelectorAll('img'));`
    + `function go(e){e.preventDefault();open(group,group.indexOf(im),im);}`
    + `im.addEventListener('click',go);im.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' ')go(e);});});`
    + `ov.querySelector('.lb-close').addEventListener('click',close);`
    + `ov.querySelector('.lb-prev').addEventListener('click',function(e){e.stopPropagation();show(i-1);});`
    + `ov.querySelector('.lb-next').addEventListener('click',function(e){e.stopPropagation();show(i+1);});`
    + `ov.addEventListener('click',function(e){if(e.target===ov)close();});`
    + `document.addEventListener('keydown',function(e){if(!ov.classList.contains('open'))return;if(e.key==='Escape')close();else if(e.key==='ArrowLeft')show(i-1);else if(e.key==='ArrowRight')show(i+1);});`
    + `})();`;
}

// --- Body ---------------------------------------------------------------
function dateSpan(start: string, end: string, current?: boolean): string {
  const e = current ? 'Present' : end;
  return [start, e].filter(Boolean).join(' – ');
}

type ImgResolver = (p: PortfolioProject, which: 'cover' | number) => string;

function sectionHtml(key: string, c: ResumeContent, data: WebsiteData, imgSrc: ImgResolver): string {
  switch (key) {
    case 'about':
      if (!data.about.trim()) return '';
      return `<section id="about"><div class="wrap"><h2>About</h2><p>${esc(data.about)}</p></div></section>`;
    case 'skills': {
      const bars = data.skillBars ?? [];
      if (isRichTemplate(data.templateId) && bars.length) {
        return `<section id="skills"><div class="wrap"><h2>Skills</h2><div class="bars">${bars.map((s) => {
          const lv = Math.max(0, Math.min(100, Math.round(s.level)));
          return `<div class="bar"><div class="bar-top"><span>${esc(s.name)}</span><span class="bar-pct">${lv}%</span></div><div class="bar-track"><i style="width:${lv}%"></i></div></div>`;
        }).join('')}</div></div></section>`;
      }
      if (!c.skills.length) return '';
      return `<section id="skills"><div class="wrap"><h2>Skills</h2>${c.skills.map((g) => `<div class="skillgroup"><b>${esc(g.name)}</b><div class="skills-grid">${g.skills.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div></div>`).join('')}</div></section>`;
    }
    case 'stats': {
      const stats = (data.stats ?? []).filter((s) => s.value || s.label);
      if (!stats.length) return '';
      return `<section id="stats" class="stats-sec"><div class="wrap"><div class="stat-strip">${stats.map((s) => `<div class="stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('')}</div></div></section>`;
    }
    case 'services': {
      const svc = (data.services ?? []).filter((s) => s.title || s.desc);
      if (!svc.length) return '';
      return `<section id="services"><div class="wrap"><h2>What I Do</h2><div class="svc-grid">${svc.map((s) => `<div class="svc"><h3>${esc(s.title)}</h3><p>${esc(s.desc)}</p></div>`).join('')}</div></div></section>`;
    }
    case 'process': {
      const steps = (data.process ?? []).filter((s) => s.title || s.desc);
      if (!steps.length) return '';
      return `<section id="process"><div class="wrap"><h2>How I Work</h2><ol class="proc">${steps.map((s, i) => `<li class="proc-step"><span class="proc-n">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(s.title)}</h3><p>${esc(s.desc)}</p></div></li>`).join('')}</ol></div></section>`;
    }
    case 'testimonials': {
      const q = (data.testimonials ?? []).filter((t) => t.quote);
      if (!q.length) return '';
      return `<section id="testimonials"><div class="wrap"><h2>Testimonials</h2><div class="quote-grid">${q.map((t) => `<figure class="quote"><blockquote>${esc(t.quote)}</blockquote><figcaption><b>${esc(t.name)}</b>${t.role ? `<span>${esc(t.role)}</span>` : ''}</figcaption></figure>`).join('')}</div></div></section>`;
    }
    case 'experience':
      if (!c.experience.length) return '';
      return `<section id="experience"><div class="wrap"><h2>Experience</h2>${c.experience.map((e) => `<div class="item"><h3>${esc(e.role)}${e.company ? ` · ${esc(e.company)}` : ''}</h3><div class="meta">${esc(dateSpan(e.start, e.end, e.current))}${e.location ? ` · ${esc(e.location)}` : ''}</div>${e.bullets.filter((b) => b.trim()).length ? `<ul>${e.bullets.filter((b) => b.trim()).map((b) => `<li>${escInline(b)}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div></section>`;
    case 'projects':
      if (!data.projects.length) return '';
      return `<section id="projects"><div class="wrap"><h2>Projects</h2><div class="projects">${data.projects.map((p) => {
        const gallery = (p.gallery ?? []).filter(Boolean);
        const galleryHtml = gallery.length ? `<div class="gallery">${gallery.map((_, i) => `<img src="${esc(imgSrc(p, i))}" alt="${esc(p.title)} — image ${i + 2}" loading="lazy">`).join('')}</div>` : '';
        return `<article class="card">${p.image ? `<img src="${esc(imgSrc(p, 'cover'))}" alt="${esc(p.title)}">` : ''}<div class="body"><h3>${esc(p.title)}</h3>${p.summary ? `<p class="summary">${esc(p.summary)}</p>` : ''}${p.description ? `<p>${esc(p.description)}</p>` : ''}${galleryHtml}${p.tech.length ? `<div class="tags">${p.tech.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}<div class="links">${p.link ? `<a href="${esc(href(p.link))}">Link</a>` : ''}${p.repo ? `<a href="${esc(href(p.repo))}">Code</a>` : ''}${p.demo ? `<a href="${esc(href(p.demo))}">Demo</a>` : ''}</div></div></article>`;
      }).join('')}</div></div></section>`;
    case 'education':
      if (!c.education.length) return '';
      return `<section id="education"><div class="wrap"><h2>Education</h2>${c.education.map((e) => `<div class="item"><h3>${esc(e.degree)}${e.institution ? ` · ${esc(e.institution)}` : ''}</h3><div class="meta">${esc(dateSpan(e.start, e.end))}</div>${e.details ? `<p>${escInline(e.details)}</p>` : ''}</div>`).join('')}</div></section>`;
    case 'contact': {
      const bits = [c.email && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`, c.phone && `<span>${esc(c.phone)}</span>`, c.location && `<span>${esc(c.location)}</span>`].filter(Boolean);
      const links = c.links.filter((l) => l.url).map((l) => `<a href="${esc(href(l.url))}">${esc(l.label || l.url)}</a>`);
      if (!bits.length && !links.length) return '';
      return `<section id="contact"><div class="wrap"><h2>Contact</h2><div class="hero"><div class="contact">${[...bits, ...links].join('')}</div></div></div></section>`;
    }
    default:
      return '';
  }
}

const NAV_LABEL: Record<string, string> = {
  about: 'About', skills: 'Skills', experience: 'Experience', education: 'Education',
  projects: 'Projects', contact: 'Contact', services: 'Services', process: 'Process', testimonials: 'Testimonials',
};

/** Full-width two-column hero used by rich portfolio templates. */
function richHero(data: WebsiteData, c: ResumeContent): string {
  const firstName = (c.fullName || '').split(' ')[0] || c.fullName || '';
  const eyebrow = data.hero.eyebrow ? `<span class="eyebrow">${esc(data.hero.eyebrow)}</span>` : '';
  const aboutShort = data.about ? `<p class="rhero-about">${esc(data.about)}</p>` : '';
  const skills = (c.skills ?? []).flatMap((g) => g.skills).filter(Boolean).slice(0, 6);
  const chips = skills.length ? `<div class="rhero-chips">${skills.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : '';
  const cta = `<div class="rhero-cta"><a class="rbtn rbtn-primary" href="#projects">View my work</a><a class="rbtn rbtn-ghost" href="#contact">Get in touch</a></div>`;
  const photo = data.theme.showPhoto !== false && c.photo
    ? `<img class="rhero-photo" src="${c.photo}" alt="${esc(c.fullName)}">`
    : `<div class="rhero-photo rhero-photo-ph">${esc((c.fullName || '•').trim().charAt(0).toUpperCase())}</div>`;
  const stat0 = data.stats?.[0];
  const stack = skills.slice(0, 2).map((s) => `<i>"${esc(s)}"</i>`).join(', ');
  const float = data.theme.dark
    ? `<div class="rhero-code" aria-hidden="true"><div class="rhero-code-bar"><span></span><span></span><span></span></div><pre><code>const <em>dev</em> = {
  name: <i>"${esc(firstName)}"</i>,
  role: <i>"${esc(c.title || 'Developer')}"</i>,
  stack: [${stack}],
};</code></pre></div>`
    : (stat0 ? `<div class="rhero-badge"><b>${esc(stat0.value)}</b><span>${esc(stat0.label)}</span></div>` : '');
  return `<header class="hero rhero" data-reveal><div class="wrap rhero-grid"><div class="rhero-main">${eyebrow}<h1>${esc(data.hero.headline)}</h1><p class="tagline">${esc(data.hero.tagline)}</p>${aboutShort}${cta}${chips}</div><div class="rhero-media"><span class="rhero-orb" aria-hidden="true"></span><div class="rhero-photo-wrap">${photo}</div>${float}</div></div></header>`;
}

export function buildBody(data: WebsiteData, imgSrc: ImgResolver): string {
  const c = data.snapshot;
  const rich = isRichTemplate(data.templateId);
  const visible = data.sections.filter((s) => s.visible);
  const navLinks = visible.filter((s) => s.key !== 'stats').map((s) => `<a href="#${s.key}">${NAV_LABEL[s.key] ?? s.key}</a>`).join('');
  const contactTop = [c.email && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`, ...c.links.filter((l) => l.url).map((l) => `<a href="${esc(href(l.url))}">${esc(l.label || l.url)}</a>`)].filter(Boolean).join('');
  const avatar = data.theme.showPhoto && c.photo ? `<img class="hero-avatar" src="${c.photo}" alt="${esc(c.fullName)}">` : '';
  const hero = rich
    ? richHero(data, c)
    : `<header class="hero" data-reveal><div class="wrap">${avatar}<h1>${esc(data.hero.headline)}</h1><p class="tagline">${esc(data.hero.tagline)}</p><div class="contact">${contactTop}</div></div></header>`;
  const sectionsHtml = visible.map((s) => sectionHtml(s.key, c, data, imgSrc)).join('\n').replace(/<section /g, '<section data-reveal ');
  const year = new Date().getFullYear();
  const footer = `<footer><div class="wrap">© ${year} ${esc(c.fullName || '')} · Built with Career Studio</div></footer>`;

  if (webLayout(data.templateId) === 'sidebar') {
    return `<div class="layout"><aside class="side">${avatar}<h1>${esc(c.fullName || 'Your Name')}</h1><p style="color:var(--soft);margin:0">${esc(c.title)}</p><nav>${navLinks}</nav><div class="contact" style="margin-top:auto;font-size:13px">${contactTop}</div></aside><div class="main">${hero}<main>${sectionsHtml}</main>${footer}</div></div>`;
  }
  const navCta = rich ? `<a class="nav-cta" href="#contact">Get in touch</a>` : '';
  const nav = `<nav class="site-nav"><div class="wrap"><strong>${esc(c.fullName || 'Portfolio')}</strong><div class="links">${navLinks}</div>${navCta}</div></nav>`;
  return `${nav}${hero}<main>${sectionsHtml}</main>${footer}`;
}

// --- Full documents -----------------------------------------------------
interface DocOptions {
  inlineAssets: boolean; // true: inline CSS/JS + data-URL images (preview); false: linked files (ZIP)
}

function head(data: WebsiteData, opts: DocOptions): string {
  const seo = data.seo;
  const fav = dataUri(faviconSvg(seo.favicon, data.theme.accent));
  const styleTag = opts.inlineAssets ? `<style>${buildCss(data)}</style>` : `<link rel="stylesheet" href="styles.css">`;
  const og = [
    `<meta property="og:title" content="${esc(seo.title)}">`,
    `<meta property="og:description" content="${esc(seo.description)}">`,
    `<meta property="og:type" content="website">`,
    seo.ogImage ? `<meta property="og:image" content="${esc(href(seo.ogImage))}">` : '',
    `<meta name="twitter:card" content="summary_large_image">`,
  ].filter(Boolean).join('\n  ');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(seo.title)}</title>
  <meta name="description" content="${esc(seo.description)}">
  <link rel="icon" href="${fav}">
  ${og}
  ${styleTag}
</head>`;
}

/** Self-contained HTML string for the in-app preview (and a valid standalone file). */
export function renderPreviewHtml(data: WebsiteData): string {
  const body = buildBody(data, (p, which) => (which === 'cover' ? p.image : (p.gallery?.[which] ?? ''))); // data URLs inline
  return `${head(data, { inlineAssets: true })}
<body class="site-${data.templateId} lay-${webLayout(data.templateId)}${isRichTemplate(data.templateId) ? ' rich' : ''}">
${body}
<script>${buildScript()}</script>
</body>
</html>`;
}

export interface SiteFile {
  path: string;
  text?: string;
  base64?: string;
}

function imageExt(dataUrl: string): string {
  const m = /^data:image\/([a-z0-9+]+);/i.exec(dataUrl);
  const t = (m?.[1] || 'png').toLowerCase();
  return t === 'jpeg' ? 'jpg' : t === 'svg+xml' ? 'svg' : t;
}

/** The full file set for the downloadable ZIP. */
export function generateSiteFiles(data: WebsiteData, siteName: string): SiteFile[] {
  // Map each portfolio image (cover + gallery) to an asset file path.
  const assetByKey = new Map<string, string>();
  const assetFiles: SiteFile[] = [];
  const keyOf = (id: string, which: 'cover' | number) => `${id}:${which}`;
  const addAsset = (id: string, which: 'cover' | number, dataUrl: string) => {
    if (!dataUrl || !dataUrl.startsWith('data:')) return;
    const suffix = which === 'cover' ? '' : `-g${which + 1}`;
    const path = `assets/project-${id}${suffix}.${imageExt(dataUrl)}`;
    assetByKey.set(keyOf(id, which), path);
    assetFiles.push({ path, base64: dataUrl.split(',')[1] ?? '' });
  };
  for (const p of data.projects) {
    addAsset(p.id, 'cover', p.image);
    (p.gallery ?? []).forEach((g, i) => addAsset(p.id, i, g));
  }
  const body = buildBody(data, (p, which) => assetByKey.get(keyOf(p.id, which)) ?? (which === 'cover' ? p.image : (p.gallery?.[which] ?? '')));
  const html = `${head(data, { inlineAssets: false })}
<body class="site-${data.templateId} lay-${webLayout(data.templateId)}${isRichTemplate(data.templateId) ? ' rich' : ''}">
${body}
<script src="script.js"></script>
</body>
</html>`;

  const robots = `User-agent: *\nAllow: /\nSitemap: sitemap.xml\n`;
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Replace https://example.com/ with your real domain -->\n<urlset xmlns="http://www.sitemap.org/schemas/sitemap/0.9">\n  <url><loc>https://example.com/</loc></url>\n</urlset>\n`;
  const readme = `# ${siteName}

A static personal website generated by Career Studio. It has **no backend** and
runs on any static host.

## Files
- \`index.html\` — the page (semantic, crawlable HTML)
- \`styles.css\`, \`script.js\` — styling and a tiny smooth-scroll enhancement
- \`assets/\` — images (if any)
- \`sitemap.xml\`, \`robots.txt\` — SEO (edit the domain in \`sitemap.xml\`)

## Deploy
**GitHub Pages:** push these files to a repo, then enable Pages (Settings →
Pages → deploy from branch, root). For a project page the site serves from
\`/<repo>/\` — all links here are relative, so that works unchanged.

**Any static host (Netlify, Cloudflare Pages, S3, …):** upload this folder.

Open \`index.html\` directly in a browser to preview offline.
`;

  return [
    { path: 'index.html', text: html },
    { path: 'styles.css', text: buildCss(data) },
    { path: 'script.js', text: buildScript() },
    { path: 'robots.txt', text: robots },
    { path: 'sitemap.xml', text: sitemap },
    { path: 'README.md', text: readme },
    ...assetFiles,
  ];
}

/** Zip the site (JSZip loaded on demand). */
export async function zipSite(data: WebsiteData, siteName: string): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();

  // Bundle the theme font so the exported site renders identically offline,
  // with @font-face prepended to styles.css pointing at the local files.
  let faceCss = '';
  try {
    const faces = await collectFontFaces([data.theme.font]);
    for (const f of faces) zip.file(`fonts/${f.filename}`, f.bytes);
    faceCss = facesToFileCss(faces, 'fonts');
  } catch { /* system fallback fonts if unavailable */ }

  for (const f of generateSiteFiles(data, siteName)) {
    if (f.path === 'styles.css' && faceCss) zip.file(f.path, `${faceCss}\n${f.text ?? ''}`);
    else if (f.base64 !== undefined) zip.file(f.path, f.base64, { base64: true });
    else zip.file(f.path, f.text ?? '');
  }
  return zip.generateAsync({ type: 'blob' });
}
