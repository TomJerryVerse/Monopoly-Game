import React from 'react';
import { f4tSdk } from '../free4talk/sdk';
import { AppearanceSkinId } from '../game/types';
import { EyeToken } from './BoardGlyphs';

interface F4TAvatarProps {
  userId: string;
  isBot?: boolean;
  color: string;
  skin?: AppearanceSkinId;
  label?: string;
  size?: number;
  inFree4Talk: boolean;
  className?: string;
}

export const F4TAvatar: React.FC<F4TAvatarProps> = ({
  userId,
  isBot = false,
  color,
  skin,
  label = 'P',
  size = 28,
  inFree4Talk,
  className = '',
}) => {
  const showIframe = inFree4Talk && !isBot && !userId.startsWith('local-') && !userId.startsWith('bot-');

  if (showIframe) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full border-2 bg-[#160f25] ${className}`}
        style={{ width: size, height: size, borderColor: color }}
      >
        <iframe
          src={f4tSdk.getAvatarUrl(userId)}
          title="Player avatar"
          sandbox="allow-scripts allow-same-origin"
          className="pointer-events-none block h-full w-full border-0"
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full select-none ${className}`}
      style={{ width: size, height: size }}
      aria-label={label}
    >
      <EyeToken color={color} skin={skin} size={size} />
    </div>
  );
};

interface F4TNameProps {
  userId: string;
  isBot?: boolean;
  fallbackName: string;
  inFree4Talk: boolean;
  width?: number;
  height?: number;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  className?: string;
}

export const F4TName: React.FC<F4TNameProps> = ({
  userId,
  isBot = false,
  fallbackName,
  inFree4Talk,
  width = 88,
  height = 18,
  fontSize = 13,
  fontWeight = 700,
  color = '#f6f3ea',
  textAlign = 'left',
  className = '',
}) => {
  const showIframe = inFree4Talk && !isBot && !userId.startsWith('local-') && !userId.startsWith('bot-');

  if (showIframe) {
    const src = f4tSdk.getNameUrl(userId, {
      fontSize: `${fontSize}px`,
      fontWeight: String(fontWeight),
      lineHeight: `${height}px`,
      color,
      textAlign,
    });
    return (
      <span
        className={`inline-flex shrink-0 items-center overflow-hidden ${className}`}
        style={{ width, height }}
      >
        <iframe
          src={src}
          title="Player name"
          sandbox="allow-scripts allow-same-origin"
          scrolling="no"
          className="pointer-events-none block border-0"
          style={{ width, height }}
        />
      </span>
    );
  }

  return (
    <span
      className={`font-f4t inline-flex shrink-0 items-center truncate ${className}`}
      style={{
        maxWidth: width,
        height,
        fontSize,
        fontWeight,
        lineHeight: `${height}px`,
        color,
        justifyContent:
          textAlign === 'right' ? 'flex-end' : textAlign === 'center' ? 'center' : 'flex-start',
      }}
    >
      {fallbackName}
    </span>
  );
};
