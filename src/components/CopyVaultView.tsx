import { useState } from 'react';
import { Copy, Check, Download, ShieldCheck, ArrowLeft } from 'lucide-react';
import { COPY_MODULES, runFirewallAudit } from '../data/copyVault';

interface CopyVaultViewProps {
  onBackToStorefront: () => void;
}

type FormatMode = 'markdown' | 'html';

export function CopyVaultView({ onBackToStorefront }: CopyVaultViewProps) {
  const [activeModuleId, setActiveModuleId] = useState<string>(COPY_MODULES[0].id);
  const [formatMode, setFormatMode] = useState<FormatMode>('markdown');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const auditResult = runFirewallAudit();
  const activeModule = COPY_MODULES.find((m) => m.id === activeModuleId) || COPY_MODULES[0];
  const activeContent = formatMode === 'markdown' ? activeModule.markdown : activeModule.html;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Fallback for restricted clipboard permissions
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleDownloadMarkdown = () => {
    const fullBundle = COPY_MODULES.map((m) => `${m.markdown}\n\n---\n`).join('\n');
    const blob = new Blob([fullBundle], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'redfeatherdynasty-conversion-copy-vault.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Vault Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E1DA]">
        <div className="space-y-2 max-w-2xl">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#161514] cursor-pointer mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Live Storefront</span>
          </button>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#161514]">
            Conversion Copy &amp; Export Vault
          </h1>
          <p className="text-sm sm:text-base text-[#44403C] leading-relaxed">
            Ready-to-paste HTML and Markdown deliverables for{' '}
            <span className="font-mono text-xs text-[#161514]">redfeatherdynasty.com</span>—including
            A/B/C headlines, 5-part email sequences, dual-rail order bumps, and FAQ handlers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#161514] bg-white border border-[#D6D3CD] hover:border-[#161514] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Full Markdown Bundle</span>
          </button>
        </div>
      </div>

      {/* Zero-Firewall-Leak Mandatory Self-Audit Strip */}
      <section
        aria-label="Zero Firewall Leak Self-Audit"
        className="bg-white border border-[#E5E1DA] rounded-lg p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#166534] shrink-0" />
            <div>
              <h2 className="font-sans text-base font-semibold text-[#161514]">
                Zero-Firewall-Leak Audit: {auditResult.passed ? 'Passed (0 Leaks Detected)' : 'Review Required'}
              </h2>
              <p className="text-xs text-[#57534E]">
                Automated Layer 3 commercial compliance scan across all copy modules
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs">
            <div>
              <span className="text-[#57534E] block">Words Scanned</span>
              <span className="font-mono font-semibold text-[#161514] tabular-nums">
                {auditResult.totalWordsScanned.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[#57534E] block">Restricted Matches</span>
              <span className="font-mono font-semibold text-[#166534] tabular-nums">
                {auditResult.flaggedTerms.length}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#F0ECE4] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#44403C]">
          {auditResult.pillarsVerified.map((pillar) => (
            <span key={pillar} className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#166534] shrink-0" />
              <span>{pillar}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Main Two-Column Copy Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Module Sidebar */}
        <aside className="lg:col-span-4 space-y-2">
          {COPY_MODULES.map((mod) => {
            const isActive = mod.id === activeModuleId;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModuleId(mod.id)}
                className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white border-[#9E1B24] shadow-xs'
                    : 'bg-[#F7F5F2] border-[#E5E1DA] hover:bg-white'
                }`}
              >
                <p
                  className={`text-sm font-semibold ${
                    isActive ? 'text-[#9E1B24]' : 'text-[#161514]'
                  }`}
                >
                  {mod.title}
                </p>
                <p className="text-xs text-[#57534E] mt-1 leading-relaxed">{mod.subtitle}</p>
              </button>
            );
          })}
        </aside>

        {/* Code / Copy Output Panel */}
        <section className="lg:col-span-8 bg-white border border-[#E5E1DA] rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E5E1DA] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-sans text-lg font-semibold text-[#161514]">
                {activeModule.title}
              </h2>
              <p className="text-xs text-[#57534E]">{activeModule.subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center p-1 bg-[#EAE6DF] rounded-md">
                <button
                  type="button"
                  onClick={() => setFormatMode('markdown')}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    formatMode === 'markdown'
                      ? 'bg-white text-[#161514] shadow-xs'
                      : 'text-[#57534E] hover:text-[#161514]'
                  }`}
                >
                  Markdown
                </button>
                <button
                  type="button"
                  onClick={() => setFormatMode('html')}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    formatMode === 'html'
                      ? 'bg-white text-[#161514] shadow-xs'
                      : 'text-[#57534E] hover:text-[#161514]'
                  }`}
                >
                  HTML
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(activeContent, `${activeModule.id}-${formatMode}`)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === `${activeModule.id}-${formatMode}` ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied {formatMode.toUpperCase()}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy {formatMode.toUpperCase()}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-6 bg-[#181716] text-[#F5F2ED] overflow-x-auto">
            <pre className="font-mono text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words">
              <code>{activeContent}</code>
            </pre>
          </div>
        </section>
      </div>
    </main>
  );
}
