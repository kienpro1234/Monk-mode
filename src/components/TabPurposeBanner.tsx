import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Compass } from 'lucide-react';

interface TabPurposeBannerProps {
  purpose: string;
  steps?: string[];
}

export const TabPurposeBanner: React.FC<TabPurposeBannerProps> = ({ purpose, steps }) => {
  const [expanded, setExpanded] = useState(false);
  const hasSteps = Boolean(steps && steps.length > 0);

  return (
    <div className={`tab-purpose-banner ${expanded ? 'is-expanded' : 'is-compact'}`}>
      <div className="tab-purpose-main">
        <span className="tab-purpose-badge">
          <Compass size={12} />
          <span>Hướng dẫn</span>
        </span>
        <span className="tab-purpose-text" title={purpose}>
          {purpose}
        </span>
        {hasSteps && (
          <button
            type="button"
            className="tab-purpose-toggle-btn"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Thu gọn các bước gợi ý' : 'Xem nhanh các bước sử dụng tab này'}
          >
            <span>{expanded ? 'Thu gọn' : `${steps!.length} bước`}</span>
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
      </div>

      {expanded && hasSteps && (
        <div className="tab-purpose-steps">
          {steps!.map((step, idx) => (
            <React.Fragment key={idx}>
              <span className="tab-purpose-step-pill">
                <strong>B{idx + 1}:</strong> {step}
              </span>
              {idx < steps!.length - 1 && <span className="tab-purpose-arrow">→</span>}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};
