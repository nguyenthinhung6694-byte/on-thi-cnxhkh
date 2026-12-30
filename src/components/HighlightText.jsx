import React from 'react';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function HighlightText({ text, query }) {
  if (!query || !query.trim() || !text) {
    return <>{text}</>;
  }

  const trimmed = query.trim();
  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, 'gi');
  const parts = String(text).split(regex);

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark key={idx} className="search-highlight">
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
