import React, { useState, useEffect } from "react";

interface IProps {
    children: string;
    style?: any;
    speed?: number;
}
export default function Wait(props: IProps) {
    const [dots, setDots] = useState("");
    useEffect(() => {
        const timer = setTimeout(() => {
            if (dots.length > 2) {
                setDots("");
            } else {
                setDots(`${dots}.`);
            }
        }, props.speed ?? 300);
        return () => clearInterval(timer);
    }, [dots]);
    return (
        <span style={props.style}>
            {props.children}
            {dots}
        </span>
    );
}
