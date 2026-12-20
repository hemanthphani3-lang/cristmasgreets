import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useExperienceStore, getDisplayName } from '../state/experienceStore';

/**
 * Unfolding parchment Christmas letter overlay personalized with the visitor's name.
 */
export const ChristmasLetter: React.FC = () => {
  const isLetterOpen = useExperienceStore((s) => s.isLetterOpen);
  const visitorName = useExperienceStore((s) => s.visitorName);
  const closeLetter = useExperienceStore((s) => s.closeLetter);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isLetterOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLetter();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLetterOpen, closeLetter]);

  if (!isLetterOpen) return null;

  const name = getDisplayName(visitorName);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="santa-letter-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeLetter();
      }}
    >
      <article className="letter-sheet">
        <button
          ref={closeBtnRef}
          type="button"
          className="letter-close-btn"
          onClick={closeLetter}
          aria-label="Close Christmas letter"
        >
          <X size={18} />
        </button>

        <div className="letter-border-inner">
          <div className="letter-wax-seal" aria-hidden="true">
            <span>SC</span>
          </div>

          <p className="letter-postmark">From the North Pole · Christmas Eve</p>

          <h2 id="santa-letter-heading" className="letter-salutation">
            Dear {name},
          </h2>

          <div className="letter-body">
            <p>
              A little Christmas magic has travelled through the snow just to find you.
            </p>
            <p>
              May your days be filled with laughter, your heart with happiness, and your life with beautiful memories.
            </p>
            <p>
              Remember that even the smallest moments can hold the greatest magic.
            </p>
            <p>Wishing you a wonderful Christmas!</p>
          </div>

          <div className="letter-signature">
            <span>With love,</span>
            <strong>Santa Claus</strong>
          </div>
        </div>
      </article>
    </div>
  );
};
