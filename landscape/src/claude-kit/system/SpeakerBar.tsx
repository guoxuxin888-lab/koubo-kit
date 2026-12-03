// CK32 说话人字幕条（对谈 / 采访用）：底部白色圆角长条，左端是当前说话人的头像，中文一行 + 英文小字一行。
// 换人只换头像和名字（参考 V10 访谈全程这一套）。替代普通字幕使用，不要两种字幕同时出现。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F} from '../core/tokens';
import {prog, rgba, useSec} from '../core/time';

export type Speaker = {id: string; name: string; avatar?: string; color: string};
export type SpokenLine = {from: number; to: number; text: string; en?: string; speaker: string};

export const SpeakerBar: React.FC<{lines: SpokenLine[]; speakers: Speaker[]; offset?: number; bottom?: number}> = ({lines, speakers, offset = 0, bottom = 46}) => {
  const t = useSec() + offset;
  const line = lines.find((l) => t >= l.from && t < l.to);
  if (!line) return null;
  const sp = speakers.find((s) => s.id === line.speaker) ?? speakers[0];
  const prev = lines.filter((l) => l.to <= line.from).pop();
  const swap = !prev || prev.speaker !== line.speaker ? prog(t, line.from, 0.35) : 1;
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: bottom, pointerEvents: 'none'}}>
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: 22,
          minWidth: 760,
          maxWidth: 1500,
          padding: '12px 36px 12px 120px',
          borderRadius: 22,
          background: 'linear-gradient(180deg, #FFFFFF 0%, #F3EDE3 100%)',
          boxShadow: `0 14px 36px rgba(0,0,0,0.35), inset 0 -4px 0 ${rgba(sp.color, 0.85)}`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 16,
            bottom: 8,
            width: 92,
            height: 92,
            borderRadius: 18,
            overflow: 'hidden',
            background: sp.color,
            boxShadow: `0 0 0 4px #fff, 0 8px 18px rgba(0,0,0,0.3)`,
            transform: `translateY(${(1 - swap) * 30}px) scale(${0.8 + 0.2 * swap})`,
            opacity: swap,
          }}
        >
          {sp.avatar ? <Img src={staticFile(sp.avatar)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : null}
        </div>
        <div style={{flex: 1, textAlign: 'center'}}>
          <div style={{fontFamily: F.caption, fontWeight: 600, fontSize: 40, lineHeight: 1.3, color: C.ink}}>{line.text}</div>
          {line.en ? <div style={{fontFamily: F.body, fontSize: 18, color: rgba(C.ink, 0.5), marginTop: 2}}>{line.en}</div> : null}
        </div>
        <div style={{position: 'absolute', left: 120, top: -30, padding: '4px 14px', borderRadius: 10, background: sp.color, color: C.cream, fontFamily: F.body, fontWeight: 800, fontSize: 18, opacity: swap}}>{sp.name}</div>
      </div>
    </AbsoluteFill>
  );
};
