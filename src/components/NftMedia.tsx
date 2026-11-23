import React, { useState, useEffect } from 'react';

type NftMediaProps = {
    src: string;
    alt: string;
    className?: string;
    mimeType?: string;
    loading?: "eager" | "lazy";
    thumbnailFallback?: string;
};

const IPFS_GATEWAYS = [
    'https://ipfs.io/ipfs/',
    'https://dweb.link/ipfs/',
    'https://gateway.pinata.cloud/ipfs/',
];

function extractIpfsPath(url: string): string | null {
    if (!url) return null;
    if (url.startsWith('ipfs://')) {
        return url.slice('ipfs://'.length).replace(/^ipfs\//, '');
    }
    const match = url.match(/\/ipfs\/([^?#]+.*)/i);
    return match ? match[1] : null;
}

export const NftMedia: React.FC<NftMediaProps> = ({ src, alt, className, mimeType, loading = 'lazy', thumbnailFallback }) => {
    const [videoError, setVideoError] = useState(false);
    const [gatewayIndex, setGatewayIndex] = useState(0);

    useEffect(() => {
        setVideoError(false);
        setGatewayIndex(0);
    }, [src]);

    const ipfsPath = extractIpfsPath(src);
    const activeSrc = ipfsPath && gatewayIndex > 0 && gatewayIndex < IPFS_GATEWAYS.length
        ? `${IPFS_GATEWAYS[gatewayIndex]}${ipfsPath}`
        : src;

    const isVideo = !videoError && (
        mimeType?.startsWith('video/') ||
        mimeType === 'image/mp4' ||
        mimeType === 'image/webm' ||
        mimeType === 'image/mov' ||
        mimeType === 'image/ogv' ||
        /\.(mp4|webm|mov|ogv)(\?|$)/i.test(activeSrc)
    );

    const isSvg = mimeType === 'image/svg+xml' || /\.svg(\?|$)/i.test(activeSrc);

    const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
        if (ipfsPath && gatewayIndex + 1 < IPFS_GATEWAYS.length) {
            setGatewayIndex((prev) => prev + 1);
            return;
        }
        const target = e.currentTarget;
        if (!videoError && thumbnailFallback && target.src !== thumbnailFallback) {
            target.src = thumbnailFallback;
        } else {
            target.src = `https://picsum.photos/seed/${alt.replace(/\s/g, '').toLowerCase() || 'nft'}/400/400`;
        }
    };

    if (isVideo) {
        return (
            <video
                src={activeSrc}
                className={className}
                autoPlay
                loop
                muted
                playsInline
                title={alt}
                onError={() => {
                    if (ipfsPath && gatewayIndex + 1 < IPFS_GATEWAYS.length) {
                        setGatewayIndex((prev) => prev + 1);
                    } else {
                        setVideoError(true);
                    }
                }}
                crossOrigin="anonymous"
            />
        );
    }

    if (isSvg) {
        return (
            <object
                data={activeSrc}
                type="image/svg+xml"
                className={className}
                title={alt}
            >
                <img
                    src={thumbnailFallback || activeSrc}
                    alt={alt}
                    className={className}
                    loading={loading}
                    onError={handleImageError}
                />
            </object>
        );
    }

    return (
        <img
            src={videoError && thumbnailFallback ? thumbnailFallback : activeSrc}
            alt={alt}
            className={className}
            loading={loading}
            onError={handleImageError}
        />
    );
};
