import React from 'react';
import { CineVaultLogo } from './CineVaultLogo';
import { VisitorCountBadge } from './VisitorCountBadge';

interface FooterProps {
  onNavigateHome?: () => void;
  onOpenPolicy?: (tab: 'privacy' | 'terms' | 'about' | 'contact' | 'dmca' | 'agreement') => void;
  onOpenGuide?: () => void;
  onOpenShortcuts?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateHome,
  onOpenPolicy,
  onOpenGuide,
  onOpenShortcuts
}) => {
  return (
    <footer id="cinevault-footer" className="cv-footer w-full border-t mt-16 py-10 text-xs" role="contentinfo">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Top Tier: Logo & Legal Nav */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 w-full md:w-auto justify-between sm:justify-start">
            <a
              href="/"
              id="footer-brand-link"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigateHome) onNavigateHome();
              }}
              className="cursor-pointer"
              aria-label="SPflix+ Home"
            >
              <CineVaultLogo variant="header" size="sm" showTagline={true} />
            </a>
          </div>

          {/* Compliance & Policy Links (Crawlable Anchor Links for Search Engines) */}
          <nav aria-label="Legal and Navigation Links" className="flex flex-wrap items-center justify-center md:justify-end gap-x-4 gap-y-2 sm:gap-x-3 text-xs cv-text-secondary">
            <a
              id="footer-link-privacy"
              href="/privacy-policy"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  onOpenPolicy && onOpenPolicy('privacy');
                }
              }}
              className="hover:text-[var(--cv-accent-text)] transition-colors cursor-pointer"
            >
              Privacy Policy
            </a>
            <span className="hidden sm:inline cv-text-subtle" aria-hidden="true">·</span>
            <a
              id="footer-link-terms"
              href="/privacy-policy?tab=terms"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  onOpenPolicy && onOpenPolicy('terms');
                }
              }}
              className="hover:text-[var(--cv-accent-text)] transition-colors cursor-pointer"
            >
              Terms of Service
            </a>
            <span className="hidden sm:inline cv-text-subtle" aria-hidden="true">·</span>
            <a
              id="footer-link-dmca"
              href="/privacy-policy?tab=dmca"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  onOpenPolicy && onOpenPolicy('dmca');
                }
              }}
              className="hover:text-[var(--cv-accent-text)] transition-colors cursor-pointer"
            >
              DMCA
            </a>
            <span className="hidden sm:inline cv-text-subtle" aria-hidden="true">·</span>
            <a
              id="footer-link-about"
              href="/privacy-policy?tab=about"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  onOpenPolicy && onOpenPolicy('about');
                }
              }}
              className="hover:text-[var(--cv-accent-text)] transition-colors cursor-pointer"
            >
              About Us
            </a>
            <span className="hidden sm:inline cv-text-subtle" aria-hidden="true">·</span>
            <a
              id="footer-link-contact"
              href="/privacy-policy?tab=contact"
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  onOpenPolicy && onOpenPolicy('contact');
                }
              }}
              className="hover:text-[var(--cv-accent-text)] transition-colors cursor-pointer"
            >
              Contact
            </a>
            <span className="hidden sm:inline cv-text-subtle" aria-hidden="true">·</span>
            <a
              id="footer-link-sitemap"
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--cv-accent-text)] transition-colors"
            >
              Sitemap
            </a>
            <span className="hidden sm:inline cv-text-subtle" aria-hidden="true">·</span>
            <a
              id="footer-link-llms"
              href="/llms.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--cv-accent-text)] transition-colors"
              title="Machine-readable specification for AI crawlers"
            >
              llms.txt
            </a>
            <span className="hidden sm:inline cv-text-subtle" aria-hidden="true">·</span>
            <button
              id="footer-link-guides"
              onClick={() => onOpenGuide && onOpenGuide()}
              className="cv-text-accent hover:underline font-semibold transition-colors cursor-pointer"
            >
              Guides
            </button>
            {onOpenShortcuts && (
              <>
                <span className="hidden sm:inline cv-text-subtle" aria-hidden="true">·</span>
                <button
                  id="footer-link-shortcuts"
                  onClick={onOpenShortcuts}
                  className="hover:text-[var(--cv-text)] transition-colors cursor-pointer flex items-center gap-1 cv-text-secondary"
                  title="Keyboard Shortcuts (?)"
                >
                  <span>Shortcuts</span>
                  <kbd className="cv-kbd px-1 text-[9px] font-mono border rounded">?</kbd>
                </button>
              </>
            )}
          </nav>

        </div>

        {/* Middle Tier: Visitor Metrics & Social Links */}
        <div id="footer-visitor-tier" className="pt-4 border-t cv-border-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
          <VisitorCountBadge variant="full" />

          <div className="flex items-center gap-3" aria-label="Social media links">
            <span className="text-[11px] cv-text-muted">Follow us</span>
            <a
              id="footer-social-youtube"
              href="https://www.youtube.com/channel/UCPwUlLADOOjJsF_2B8-yPRA"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="SPflix+ on YouTube"
              title="YouTube"
              className="w-9 h-9 rounded-lg border cv-border cv-card flex items-center justify-center cv-text-secondary hover:text-[#FF0000] hover:border-[#FF0000]/50 hover:bg-[#FF0000]/10 transition-colors"
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
              </svg>
            </a>
            <a
              id="footer-social-facebook"
              href="https://facebook.com/SPflix.tv"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="SPflix+ on Facebook"
              title="Facebook"
              className="w-9 h-9 rounded-lg border cv-border cv-card flex items-center justify-center cv-text-secondary hover:text-[#1877F2] hover:border-[#1877F2]/50 hover:bg-[#1877F2]/10 transition-colors"
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
              </svg>
            </a>
          </div>
        </div>

        {/* Bottom Tier: Disclaimer, Copyright & User Agreement Notice */}
        <div className="pt-4 border-t cv-border-subtle space-y-3 text-[11px] text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="cv-text-muted max-w-2xl">
              SPflix+ (Sasuu Prosper Flix Plus) operates as a movie and TV series discovery directory. Discover. Explore. Connect.
            </p>
            <p className="cv-text-subtle whitespace-nowrap">
              © 2026 SPflix+. All rights reserved.
            </p>
          </div>

          <div className="pt-2 border-t cv-border-subtle cv-text-muted leading-relaxed text-center">
            <p id="footer-user-agreement-notice">
              By using this site you agree to and accept our User Agreement, which can be read{' '}
              <button
                type="button"
                id="footer-link-user-agreement"
                onClick={() => onOpenPolicy && onOpenPolicy('agreement')}
                className="cv-text-accent hover:underline font-semibold cursor-pointer transition-colors"
              >
                here
              </button>
              .
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
