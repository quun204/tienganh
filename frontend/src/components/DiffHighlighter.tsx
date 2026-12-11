import React from 'react';
import type { WordDiffItem } from '../types';

interface Props {
  diffs: WordDiffItem[];
}

export const DiffHighlighter: React.FC<Props> = ({ diffs }) => {
  if (!diffs || diffs.length === 0) return null;

  return (
    <div className="diff-wrap">
      {diffs.map((d, idx) => {
        if (d.status === 'correct') {
          return (
            <span key={idx} className="diff-token correct" title="Chính xác">
              {d.expected}
            </span>
          );
        }
        if (d.status === 'skipped') {
          return (
            <span key={idx} className="diff-token skipped" title="Từ dẫn dắt — đã bỏ qua (không trừ điểm)">
              ⏭ {d.expected}
            </span>
          );
        }
        if (d.status === 'typo') {
          return (
            <span key={idx} className="diff-token typo" title={`Gần đúng (${d.similarity}%)`}>
              <span style={{ textDecoration: 'line-through', opacity: 0.7 }}>{d.actual}</span>
              <span>→ {d.expected}</span>
            </span>
          );
        }
        if (d.status === 'wrong') {
          return (
            <span key={idx} className="diff-token wrong" title="Sai từ">
              <span style={{ textDecoration: 'line-through', opacity: 0.7 }}>{d.actual}</span>
              <span>→ {d.expected}</span>
            </span>
          );
        }
        if (d.status === 'missing') {
          return (
            <span key={idx} className="diff-token missing" title="Thiếu từ">
              + {d.expected}
            </span>
          );
        }
        return (
          <span key={idx} className="diff-token extra" title="Từ thừa">
            {d.actual}
          </span>
        );
      })}
    </div>
  );
};
