import { useRef } from "react";
import styled from "@emotion/styled";
import { documentCopy } from "./document-copy";
import { IconButton } from "ui";
import { makeStyles } from "@mui/styles";

import { Share as ShareIcon, FileCopy as CopyIcon } from "ui/icons";
import classnames from "classnames";

const useStyle = makeStyles((theme: any) => ({
    root: {
        color: theme.palette.primary.main,
    },
}));

const Code = styled.div`
    padding-left: 10px;
    padding-right: 5px;
    border: 1px dashed currentColor;
    border-radius: 20px;
    display: flex;
    align-items: center;
    > span {
        overflow-x: auto;
        flex: 1;
    }
    button {
        padding: 5px;
        .MuiSvgIcon-root {
            font-size: 1em;
        }
    }
`;

interface IProps {
    title: string;
    text: string;
    url?: string;
    className?: string;
    onCopy?: () => void;
}

export default function SharableText(props: IProps) {
    const container = useRef<HTMLElement>(null);
    const classes = useStyle();
    const handleCopy = () => {
        if (!container.current || !documentCopy(container.current)) {
            return;
        }
        if (props.onCopy) {
            props.onCopy();
        }
    };

    const share = "share" in navigator;
    const handleShare = async () => {
        const shareData = {
            title: props.title,
            text: props.text,
            url: props.url,
        };
        if (navigator.share) {
            await navigator.share(shareData).catch((_) => {});
        }
    };

    return (
        <Code className={classnames(classes.root, props.className)}>
            <span ref={container} onClick={handleCopy}>
                {props.url ?? props.text}
            </span>
            {share ? (
                <IconButton size="small" color="inherit" onClick={handleShare}>
                    <ShareIcon />
                </IconButton>
            ) : (
                <IconButton size="small" color="inherit" onClick={handleCopy}>
                    <CopyIcon />
                </IconButton>
            )}
        </Code>
    );
}
