import React, { HTMLAttributes, ImgHTMLAttributes, useEffect, useState } from "react";
import { getMedia } from "../media";
import styled from "styled-components";

interface IImageProps extends ImgHTMLAttributes<HTMLImageElement> {
    imageId: string;
    onLoaded?(path: string): void;
    container?: HTMLAttributes<HTMLDivElement>;
}

export function Image({ imageId, container, onLoaded, ...props }: IImageProps) {
    const [src, setSrc] = useState<string>();
    const [err, setError] = useState<string>();
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        (async () => {
            setLoading(true);
            setError(undefined);
            try {
                const p = await getMedia(imageId);
                console.log({ source: p });
                setSrc(p);
                onLoaded && onLoaded(p);
            } catch (err: any) {
                setError(err.message);
            }
            setLoading(false);
        })();
    }, [imageId]);
    if (err) {
        return (
            <div {...container}>
                <Error message={err} />
            </div>
        );
    }
    if (loading) {
        return (
            <div>
                <Loading />
            </div>
        );
    }
    return (
        <div {...container}>
            <img {...props} src={src} />
        </div>
    );
}

const Container = styled.div`
    height: 250px;
    width: 250px;
    display: flex;
    align-items: center;
    justify-content: center;
`;

const ErrorContainer = styled.div`
    color: #b00020;
`;

function Error({ message }: { message: string }) {
    return (
        <Container>
            <div className="text-center">
                <ErrorContainer>{message}</ErrorContainer>
                <div>
                    <small> This image might have been deleted or not synced with this device</small>
                </div>
            </div>
        </Container>
    );
}

function Loading() {
    return (
        <Container>
            <span>Loading...</span>
        </Container>
    );
}
