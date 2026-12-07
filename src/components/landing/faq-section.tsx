"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { SmoothView } from "@/components/smooth-view";
import { FAQ_CATEGORIES, FAQ_ITEMS, type FaqCategory } from "./landing-data";

export function FaqSection() {
  const [category, setCategory] = useState<FaqCategory>("All");

  const visibleItems =
    category === "All" ? FAQ_ITEMS : FAQ_ITEMS.filter((item) => item.category === category);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="bg-[var(--lb-white)] py-[var(--lb-section-pad)] transition-colors duration-300"
    >
      <div className="lb-container">
        <div className="mx-auto max-w-[900px]">
          <h2 id="faq-heading" className="lb-h2 text-[var(--lb-ink)]">
            Questions? Answered plainly.
          </h2>

          {/* Category Filter Pills */}
          <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Filter FAQ by topic">
            {FAQ_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-2 text-[14px] font-medium transition-colors duration-200 ${
                    active
                      ? "bg-[var(--lb-ink)] text-[var(--lb-on-ink)]"
                      : "bg-[var(--lb-surface)] text-[var(--lb-ink)] hover:bg-[var(--lb-hover)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Native <details> Accordion */}
          <SmoothView viewKey={category} className="mt-8 border-t border-[var(--lb-subtle)]">
            {visibleItems.map((item) => (
              <details key={item.q} className="lb-faq-details">
                <summary className="lb-faq-summary">
                  <span>{item.q}</span>
                  <span className="lb-faq-plus" aria-hidden>
                    <Plus size={18} strokeWidth={2} />
                  </span>
                </summary>
                <div className="pb-5 pr-12 text-[15px] leading-[24px] text-[var(--lb-muted)]">
                  <p>{item.a}</p>
                </div>
              </details>
            ))}
          </SmoothView>
        </div>
      </div>
    </section>
  );
}
