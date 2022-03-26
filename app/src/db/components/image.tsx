import React, { ImgHTMLAttributes, useEffect, useState } from "react";
import { getMedia } from "../media";
import styled from "styled-components";

interface IImageProps extends ImgHTMLAttributes<HTMLImageElement> {
    containerClass?: string;
    imageId: string;
}

export function Image({ imageId, containerClass, ...props }: IImageProps) {
    const [src, setSrc] = useState<string>();
    const [err, setError] = useState<string>();
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        setLoading(true);
        setError(undefined);
        getMedia(imageId)
            .then(setSrc)
            .catch((err) => setError(err.message))
            .then(() => setLoading(false));
    }, [imageId]);
    if (loading) {
        return (
            <div>
                <Loading />
            </div>
        );
    }
    return <div className={containerClass}>{err ? <Err>{err}</Err> : <img {...props} src={src} />}</div>;
}

const Err = styled.div`
    color: red;
`;

function Loading() {
    return <div>Loading...</div>;
}
