import {
  ArrowUpRight,
  CalendarClock,
  Check,
  Code2,
  Database,
  FileJson,
  GitBranch,
  HardDrive,
  Infinity as RingsIcon,
  Layers,
  Lock,
  Mail,
  Network,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

interface LandingPageProps {
  hasSavedTree: boolean;
  savedPeopleCount: number;
  onLaunchStudio: () => void;
  onLoadSampleAndLaunch: () => void;
}

export function LegacyWaveLogo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
          light ? 'bg-white text-[#1C1917]' : 'bg-[#1C1917] text-[#F7F3EC]'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4.5 w-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 15c2.5-4 5-4 7.5 0s5 4 7.5 0c1-1.6 2-2.4 3-2.4" />
          <path d="M12 12V6" />
          <circle cx="12" cy="4.5" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="7" cy="18.5" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="17" cy="18.5" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      </div>
      <span
        className={`font-serif-editorial text-lg font-semibold tracking-tight ${
          light ? 'text-[#F7F3EC]' : 'text-[#1C1917]'
        }`}
      >
        LegacyWave
      </span>
    </div>
  );
}

export function LandingPage({
  hasSavedTree,
  savedPeopleCount,
  onLaunchStudio,
  onLoadSampleAndLaunch,
}: LandingPageProps) {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F7F3EC] text-[#1C1917]">
      {/* Clean Editorial Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#E5DDD1] bg-[#F7F3EC]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <LegacyWaveLogo />

          <nav className="hidden items-center gap-8 text-sm font-medium text-[#78716C] sm:flex">
            <a href="#features" className="transition hover:text-[#1C1917]">
              Features
            </a>
            <a href="#why" className="transition hover:text-[#1C1917]">
              Why LegacyWave
            </a>
            <a href="#backup" className="transition hover:text-[#1C1917]">
              Manual Backup
            </a>
          </nav>

          <button
            onClick={onLaunchStudio}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-[#F7F3EC] transition hover:bg-[#8C6A4A] sm:px-5 sm:text-sm"
          >
            {hasSavedTree ? `Open Tree (${savedPeopleCount})` : 'Open Studio'}
          </button>
        </div>
      </header>

      {/* Hero Section with Warm Archival Tree Showcase */}
      <section className="relative border-b border-[#E5DDD1] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#DDD3C4] bg-white px-4 py-1 text-xs font-medium text-[#78716C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8C6A4A]" />
              Local-First Family Archive · Zero Backend
            </span>

            <h1 className="font-serif-editorial mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-[#1C1917] sm:text-6xl">
              Trace Every Root.
              <br />
              <span className="italic text-[#8C6A4A]">Own Your Story.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#78716C] sm:text-base">
              An heirloom-grade family tree studio crafted to preserve generations, portraits,
              English &amp; Hindi relationships, and portable manual backups that stay yours forever.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={onLaunchStudio}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-6 py-3 text-sm font-semibold text-[#F7F3EC] shadow-sm transition hover:bg-[#8C6A4A]"
              >
                {hasSavedTree ? 'Continue My Tree' : 'Start Your Family Tree'}
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button
                onClick={onLoadSampleAndLaunch}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D8CEC0] bg-white px-6 py-3 text-sm font-semibold text-[#1C1917] transition hover:border-[#8C6A4A] hover:text-[#8C6A4A]"
              >
                <Sparkles className="h-4 w-4 text-[#8C6A4A]" />
                Explore Sample Tree
              </button>
            </div>
          </div>

          {/* Archival 3-Generation Family Tree Preview */}
          <div className="mx-auto mt-14 max-w-4xl rounded-2xl border border-[#E5DDD1] bg-[#FBF9F4] p-5 shadow-[0_12px_40px_rgba(28,25,23,0.06)] sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE9DF] pb-3">
              <div>
                <div className="font-serif-editorial text-sm font-semibold text-[#1C1917]">
                  Sample Heritage Tree
                </div>
                <div className="text-[11px] text-[#8C8479]">
                  3 generations preview · 1928 – Present
                </div>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-[#78716C]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-px w-4 bg-[#8C6A4A]" />
                  Union
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-px w-4 bg-[#A89F91]" />
                  Lineage
                </span>
              </div>
            </div>

            {/* Gen 1 */}
            <div className="mx-auto grid max-w-lg grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
              <div className="lw-paper-card flex items-center gap-2.5 rounded-xl p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D3E1EC] bg-[#EAF1F7] text-xs font-semibold text-[#4C6D8A]">
                  HA
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#1C1917]">Late Harilal</div>
                  <div className="text-[10px] text-[#8C8479]">1928 – 2004</div>
                </div>
              </div>

              <div className="flex flex-col items-center">
                <span className="mb-0.5 text-[9px] font-medium text-[#8C6A4A]">m. 1951</span>
                <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#B08A68] bg-[#F7F3EC] text-[#8C6A4A]">
                  <RingsIcon className="h-3 w-3" />
                </div>
              </div>

              <div className="lw-paper-card flex items-center gap-2.5 rounded-xl p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EED5DC] bg-[#F8EBEE] text-xs font-semibold text-[#8E4F5E]">
                  SA
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#1C1917]">Late Savita</div>
                  <div className="text-[10px] italic text-[#8C8479]">née Mehta</div>
                </div>
              </div>
            </div>

            {/* Branch Lines */}
            <svg viewBox="0 0 500 42" className="mx-auto h-10 w-full max-w-lg" fill="none">
              <path
                d="M250 0 L250 18 M250 18 C250 26, 125 18, 125 42 M250 18 C250 26, 375 18, 375 42"
                stroke="#A89F91"
                strokeWidth="1.4"
              />
            </svg>

            {/* Gen 2 */}
            <div className="mx-auto grid max-w-lg grid-cols-2 gap-3 sm:gap-6">
              <div className="lw-paper-card flex items-center gap-2.5 rounded-xl p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D3E1EC] bg-[#EAF1F7] text-xs font-semibold text-[#4C6D8A]">
                  RA
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#1C1917]">Ramesh Ahuja</div>
                  <div className="truncate text-[10px] text-[#78716C]">Civil Engineer</div>
                </div>
              </div>
              <div className="lw-paper-card flex items-center gap-2.5 rounded-xl border-[#8C6A4A] p-3 ring-2 ring-[#8C6A4A]/15">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EED5DC] bg-[#F8EBEE] text-xs font-semibold text-[#8E4F5E]">
                  KD
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#1C1917]">Kiran Desai</div>
                  <div className="truncate text-[10px] text-[#78716C]">Pediatrician</div>
                </div>
              </div>
            </div>

            {/* Bilingual Relation Readout */}
            <div className="mx-auto mt-6 flex max-w-lg flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DDD1] bg-white px-4 py-3">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8C8479]">
                  Harilal → Kiran
                </div>
                <div className="text-sm font-semibold text-[#1C1917]">
                  Daughter <span className="font-medium text-[#8C6A4A]">· बेटी (Beti)</span>
                </div>
              </div>
              <span className="rounded-md bg-[#F7F3EC] px-2.5 py-1 text-[11px] font-medium text-[#78716C]">
                1 generation
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#8C6A4A]">
            Features
          </span>
          <h2 className="font-serif-editorial mt-2 text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
            Everything your family archive deserves.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#78716C] sm:text-base">
            Designed with calm, archival clarity for multi-generational trees, bilingual kinship,
            and effortless editing.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Network,
              title: 'Archival Tree Canvas',
              desc: 'Auto-arranged couples side-by-side with marriage dates, pan/zoom, search, surname/tag filters, soft gender tints, and Late prefixes.',
            },
            {
              icon: GitBranch,
              title: 'English + Hindi Kinship',
              desc: 'Compute exact blood and in-law relationships with paternal & maternal Hindi terms (दादा/नाना, बुआ/मौसी, चचेरा/ममेरा भाई).',
            },
            {
              icon: Users,
              title: 'Rich Profiles & Photos',
              desc: 'Store maiden names, calendar birth/death dates, birth place, occupation, religion dropdown, caste, custom tags, and multiple photos.',
            },
            {
              icon: CalendarClock,
              title: 'Timeline & GEDCOM',
              desc: 'View births, marriages, and deaths chronologically. Import and export universal GEDCOM 5.5.1 (.ged) files anytime.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="lw-paper-card rounded-2xl p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F3EC] text-[#8C6A4A]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-serif-editorial mt-5 text-lg font-semibold text-[#1C1917]">
                  {feat.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#78716C]">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why Choose LegacyWave */}
      <section id="why" className="border-y border-[#E5DDD1] bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#8C6A4A]">
              Why Choose LegacyWave
            </span>
            <h2 className="font-serif-editorial mt-2 text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
              Built for privacy, longevity, and zero lock-in.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: Lock,
                num: '01',
                title: 'Private by Architecture',
                desc: 'No backend, no sign-ups, no cloud tracking. Every profile and family photograph stays strictly inside your browser’s IndexedDB.',
              },
              {
                icon: Database,
                num: '02',
                title: 'No Accounts or Paywalls',
                desc: 'Open the studio and start building immediately with unlimited members, photos, and full exports completely free.',
              },
              {
                icon: ShieldCheck,
                num: '03',
                title: 'Host Anywhere for Free',
                desc: 'Lightweight static web app ready for one-click deployment on Vercel, Netlify, or Cloudflare Pages.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="rounded-2xl border border-[#EFE9DF] bg-[#FBF9F4] p-6">
                  <div className="flex items-center justify-between">
                    <Icon className="h-5 w-5 text-[#8C6A4A]" />
                    <span className="font-serif-editorial text-xs font-semibold text-[#A89F91]">
                      {item.num}
                    </span>
                  </div>
                  <h3 className="font-serif-editorial mt-5 text-lg font-semibold text-[#1C1917]">
                    {item.title}
                  </h3>
                  <div className="my-3 h-px w-8 bg-[#8C6A4A]/40" />
                  <p className="text-sm leading-relaxed text-[#78716C]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Manual Backup & Zero Dependency (Deep Espresso Contrast Section) */}
      <section id="backup" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="rounded-3xl bg-[#1C1917] p-8 text-[#F7F3EC] sm:p-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-[#D6C3B0]">
                <HardDrive className="h-3.5 w-3.5 text-[#C8A889]" />
                Manual Backup · Zero App Dependency
              </span>
              <h2 className="font-serif-editorial mt-5 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Never lose your family history to a shutdown or subscription change.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#BDB5AA] sm:text-base">
                LegacyWave frees your family archive from proprietary platforms. Simple, portable
                manual backups ensure your tree remains readable and editable decades from now —
                reducing your dependency on this app or any third-party service.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-[#EDE7DE]">
                {[
                  'One-click lossless .json backup includes every profile, custom tag, religion, caste, and embedded photo.',
                  'Human-readable open files remain accessible forever — even without LegacyWave.',
                  'Save copies on your laptop, USB drive, or Google Drive and share directly with relatives.',
                  'Export universal GEDCOM (.ged) anytime to switch to any other genealogy software.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8C6A4A] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-white/12 bg-white/5 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8C6A4A] text-white">
                    <FileJson className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Primary Backup · .json</div>
                    <div className="text-xs text-[#BDB5AA]">100% lossless full archive</div>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#BDB5AA]">
                  Saves every portrait photo, tag, date, note, and relationship in one self-contained
                  file you can restore on any browser.
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/5 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Standard Export · .ged</div>
                    <div className="text-xs text-[#BDB5AA]">GEDCOM 5.5.1 compatible</div>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#BDB5AA]">
                  Share with relatives or open in Ancestry, FamilySearch, MyHeritage, or Gramps with
                  zero vendor lock-in.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Developer Info */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <div className="lw-paper-card flex flex-col items-start justify-between gap-4 rounded-2xl px-6 py-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F7F3EC] text-[#8C6A4A]">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#8C6A4A]">
                Built By
              </div>
              <div className="font-serif-editorial text-base font-semibold text-[#1C1917]">
                Paras Kamdar
              </div>
              <p className="text-xs text-[#78716C]">
                Independent Developer · Crafted with privacy &amp; family heritage in mind.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <a
              href="mailto:kamdarparas90@gmail.com"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-[#FBF9F4] px-3 py-1.5 font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
            >
              <Mail className="h-3.5 w-3.5 text-[#8C6A4A]" />
              Email
            </a>
            <a
              href="https://github.com/paraskamdar700"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-[#FBF9F4] px-3 py-1.5 font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
            >
              GitHub
              <ArrowUpRight className="h-3.5 w-3.5 text-[#8C6A4A]" />
            </a>
            <a
              href="https://www.linkedin.com/in/paras-kamdar/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD3C4] bg-[#FBF9F4] px-3 py-1.5 font-medium text-[#44403C] transition hover:border-[#8C6A4A] hover:text-[#1C1917]"
            >
              LinkedIn
              <ArrowUpRight className="h-3.5 w-3.5 text-[#8C6A4A]" />
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5DDD1] bg-[#F7F3EC] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#78716C] sm:flex-row sm:px-6">
          <LegacyWaveLogo />
          <p className="text-center">
            Trace Every Root. Own Your Story. — Built for local-first privacy &amp; manual backups.
          </p>
          <button
            onClick={onLaunchStudio}
            className="font-semibold text-[#1C1917] transition hover:text-[#8C6A4A]"
          >
            Open Studio →
          </button>
        </div>
      </footer>
    </div>
  );
}
