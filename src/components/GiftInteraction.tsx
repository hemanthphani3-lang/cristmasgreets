import React, { useEffect, useRef } from 'react';
import { Gift, Heart, Snowflake, Sparkles, Star, X } from 'lucide-react';
import { GIFT_BOXES } from '../types/experience';
import { useExperienceStore, getDisplayName } from '../state/experienceStore';

const ICONS = {
  star: Star,
  heart: Heart,
  snowflake: Snowflake,
  sparkles: Sparkles,
  gift: Gift,
};

/**
 * Interactive gift reveal modal + subtle transient interaction toast banner.
 */
export const GiftInteraction: React.FC = () => {
  const activeGiftId = useExperienceStore((s) => s.activeGiftId);
  const visitorName = useExperienceStore((s) => s.visitorName);
  const openedGifts = useExperienceStore((s) => s.openedGifts);
  const closeGiftModal = useExperienceStore((s) => s.closeGiftModal);
  const activeToast = useExperienceStore((s) => s.activeToast);
  const clearToast = useExperienceStore((s) => s.clearToast);

  const closeRef = useRef<HTMLButtonElement>(null);

  const gift = activeGiftId ? GIFT_BOXES.find((g) => g.id === activeGiftId) : null;
  const name = getDisplayName(visitorName);

  useEffect(() => {
    if (!gift) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeGiftModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gift, closeGiftModal]);

  useEffect(() => {
    if (!activeToast) return;
    const id = window.setTimeout(clearToast, 4200);
    return () => window.clearTimeout(id);
  }, [activeToast, clearToast]);

  const Icon = gift ? ICONS[gift.icon] : Gift;

  return (
    <>
      {gift && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gift-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeGiftModal();
          }}
        >
          <div className="gift-card">
            <button
              ref={closeRef}
              type="button"
              className="gift-close-btn"
              onClick={closeGiftModal}
              aria-label="Close gift message"
            >
              <X size={18} />
            </button>

            <div
              className="gift-badge"
              style={{ borderColor: gift.ribbonColor, color: gift.accentColor }}
            >
              <Icon size={24} />
            </div>

            <p className="gift-eyebrow">{gift.label}</p>
            <h2 id="gift-modal-title" className="gift-title">
              {gift.title}
            </h2>
            <p className="gift-message">{gift.message(name)}</p>
            <p className="gift-progress">
              {openedGifts.length} of {GIFT_BOXES.length} gifts discovered under the tree
            </p>
          </div>
        </div>
      )}

      {activeToast && (
        <div className="magic-toast" key={activeToast.id} role="status" aria-live="polite">
          <Sparkles size={15} className="toast-icon" />
          <div>
            <strong>{activeToast.title}</strong>
            <p>{activeToast.body}</p>
          </div>
        </div>
      )}
    </>
  );
};
