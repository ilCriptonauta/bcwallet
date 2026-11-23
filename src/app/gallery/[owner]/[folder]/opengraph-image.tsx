import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Bacon Wallet Curated NFT Gallery';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ owner: string; folder: string }>;
}) {
  const { owner, folder } = await params;
  const rawFolderName = decodeURIComponent(folder).replace(/-/g, ' ');
  const folderName =
    rawFolderName.charAt(0).toUpperCase() + rawFolderName.slice(1);
  const displayOwner = owner.startsWith('erd1')
    ? `${owner.slice(0, 8)}...${owner.slice(-4)}`
    : owner.startsWith('@')
      ? owner
      : `@${decodeURIComponent(owner)}`;

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0c0c0e',
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(255, 92, 0, 0.22), transparent 45%), radial-gradient(circle at 80% 80%, rgba(255, 184, 0, 0.14), transparent 50%)',
          padding: '64px 72px',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #FF5C00, #FFB800)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '26px',
                fontWeight: 900,
              }}
            >
              🥓
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <span
                style={{
                  fontSize: '24px',
                  fontWeight: 900,
                  letterSpacing: '-0.02em',
                }}
              >
                Bacon Wallet
              </span>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#FF5C00',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                }}
              >
                MultiversX NFT Gallery
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 22px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              fontSize: '18px',
              fontWeight: 800,
              color: '#f4f4f5',
            }}
          >
            Curated by {displayOwner}
          </div>
        </div>

        {/* Center Folder Title */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            marginTop: '20px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              fontWeight: 800,
              color: '#FFB800',
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
            }}
          >
            ★ Featured Collection Folder
          </div>
          <div
            style={{
              fontSize: folderName.length > 22 ? '64px' : '80px',
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              color: '#ffffff',
              display: 'flex',
            }}
          >
            {folderName}
          </div>
          <div
            style={{
              fontSize: '22px',
              fontWeight: 600,
              color: 'rgba(255, 255, 255, 0.55)',
              maxWidth: '780px',
            }}
          >
            Explore this curated digital collectibles showcase on Bacon Wallet.
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            paddingTop: '28px',
          }}
        >
          <div
            style={{
              fontSize: '16px',
              fontWeight: 700,
              color: 'rgba(255, 255, 255, 0.4)',
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
            }}
          >
            baconwallet.vercel.app
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '12px 26px',
              borderRadius: '18px',
              background: 'linear-gradient(90deg, #FF5C00, #FF8A00)',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 900,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            View Gallery →
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
