// 演示合成右上角的模板名（工具画面，不用于发布）。
import React from 'react';
import {C, F} from '../core/tokens';
import {rgba} from '../core/time';

export const DemoLabel: React.FC<{id: string; name: string; note?: string}> = ({id, name, note}) => (
  <div
    style={{
      position: 'absolute',
      right: 28,
      bottom: 22,
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '8px 14px',
      borderRadius: 10,
      background: 'rgba(10,9,8,0.62)',
      border: `1px solid ${rgba(C.cream, 0.18)}`,
      fontFamily: F.body,
      fontSize: 18,
      color: rgba(C.cream, 0.85),
      zIndex: 50,
    }}
  >
    <b style={{color: C.yellow, fontWeight: 800}}>{id}</b>
    <span>{name}</span>
    {note ? <span style={{color: rgba(C.cream, 0.55)}}>· {note}</span> : null}
  </div>
);
