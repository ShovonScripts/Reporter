import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0E0E0E',
          borderRadius: '38px',
          color: '#FAF9F6',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div
          style={{
            fontSize: '84px',
            fontWeight: 700,
            letterSpacing: '-3px',
            lineHeight: 1,
          }}
        >
          EB
        </div>
        <div
          style={{
            width: '76px',
            height: '8px',
            borderRadius: '4px',
            backgroundColor: '#7BA4E0',
            marginTop: '14px',
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}
