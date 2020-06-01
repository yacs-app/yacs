import React, { useState, useRef } from "react";
import styled from "styled-components";
import documentCopy from "./documentCopy";
import IconButton from "@material-ui/core/IconButton";
import CopyIcon from "@material-ui/icons/FileCopy";
import ShareIcon from "@material-ui/icons/Share";

const Code = styled.div`
	padding-left: 10px;
    padding-right: 5px;
	border: 1px dashed teal;
    color: teal;
	border-radius: 20px;
	display: flex;
	align-items: center;
	word-break: break-word;
    button {
        padding: 5px;
    }
	> span: {
		flex: 1;
        /* white-space: nowrap; */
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
    const handleCopy = (e: any) => {
        if (!container.current || !documentCopy(container.current)) {
			return;
        }
        if (props.onCopy) {
            props.onCopy();
        }
    }
    
    const share = "share" in navigator;
    const handleShare = async () => {
        const shareData = {
            title: props.title,
            text: props.text,
            url: props.url
        }
        if (navigator.share) {
            await navigator.share(shareData)
        }
    }
    
    return (
        <Code className={props.className}>
            <span style={{flex: 1}} ref={container} onClick={handleCopy}>{props.url ?? props.text}</span>
            { share 
                ? <IconButton size="small" color="primary" onClick={handleShare}><ShareIcon style={{height: 20}} /></IconButton>
                : <IconButton size="small" color="primary" onClick={handleCopy}><CopyIcon /></IconButton>
            }
        </Code>
    );
}
