import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { BEYOND_KHAKI_PRIVACY_NOTICE_VERSION } from '../../types/beyondKhaki';

interface PrivacyNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PrivacyNoticeModal({ isOpen, onClose }: PrivacyNoticeModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-bk-forest-deep/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bk-privacy-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white text-bk-forest rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto border border-bk-khaki/50 shadow-xl">
        <div className="sticky top-0 bg-white border-b border-bk-khaki/30 px-6 py-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-display font-semibold uppercase tracking-[0.14em] text-bk-forest/60">
              Beyond Khaki · Privacy Notice ({BEYOND_KHAKI_PRIVACY_NOTICE_VERSION})
            </p>
            <h2 id="bk-privacy-title" className="text-2xl font-editorial text-bk-forest mt-0.5">
              How we handle your submission
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close privacy notice"
            className="p-2 rounded-lg text-bk-forest/70 hover:text-bk-forest hover:bg-bk-ivory transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-6 space-y-5 font-body text-sm leading-relaxed text-bk-forest/85">
          <section>
            <h3 className="font-display font-semibold text-bk-forest mb-1.5">
              1. What we collect
            </h3>
            <p>
              We collect only the details you choose to share in this form: your full or preferred
              name, email address, NYSC status, story category, story summary, participation
              preference, and any optional contact or background details you provide. We do not ask
              for NYSC state codes, call-up numbers, identity documents, or home addresses.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold text-bk-forest mb-1.5">
              2. Private storage & editorial access
            </h3>
            <p>
              Submissions are transmitted securely and stored privately for review exclusively by
              authorized NYSC Diary editorial personnel. Your submission will never appear publicly
              on the website without editorial review and your explicit permission.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold text-bk-forest mb-1.5">
              3. Public anonymity vs. internal review
            </h3>
            <p>
              Selecting the anonymous storytelling preference means that if your story is selected,
              your name and identifying details will be withheld in public content. Our internal
              editorial team still reads your submission and contact information so we can follow up
              with you responsibly.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold text-bk-forest mb-1.5">
              4. Separate consent for recording & publication
            </h3>
            <p>
              Submitting this form grants NYSC Diary permission to review your submission and
              contact you about Beyond Khaki. It does not guarantee selection, and it does not
              authorize recording or publishing an interview or story — those always require a
              separate informed consent step.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold text-bk-forest mb-1.5">
              5. Your choices & deletion requests
            </h3>
            <p>
              You may request access to, correction of, or deletion of your submission at any time
              by emailing{' '}
              <a
                href="mailto:help@nyscdiary.com?subject=Beyond%20Khaki%20Privacy%20Request"
                className="underline underline-offset-2 text-bk-forest font-medium hover:text-bk-terracotta"
              >
                help@nyscdiary.com
              </a>
              .
            </p>
          </section>
        </div>

        <div className="sticky bottom-0 bg-bk-ivory/80 border-t border-bk-khaki/30 px-6 py-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-bk-forest text-bk-ivory text-sm font-display font-medium rounded-lg hover:bg-bk-forest-muted transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
