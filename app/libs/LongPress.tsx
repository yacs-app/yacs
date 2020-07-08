import React from "react";

type Timeout = ReturnType<typeof setTimeout>;

interface IProps {
    children: React.ReactElement;
    onLongPress: (e: React.MouseEvent<HTMLElement>) => void;
    onClick?: (e: React.MouseEvent<HTMLElement>) => void;
}
export default class LongPress extends React.Component<IProps> {
    private buttonPressTimer?: Timeout;

    private hasPress: boolean = false;

    handleButtonPress = (e: React.MouseEvent<HTMLElement>) => {
        this.buttonPressTimer = setTimeout(() => {
            this.hasPress = true;
            this.props.onLongPress(e);
        }, 500);
    };

    handleButtonRelease = (e: any) => {
        clearTimeout(this.buttonPressTimer!);
    };

    handleClick = (e: React.MouseEvent<HTMLElement>) => {
        if (this.hasPress) {
            this.hasPress = false;
            return;
        }
        console.log("Trigger click");
        if (this.props.onClick) {
            this.props.onClick(e);
        }
    };

    render() {
        return React.cloneElement(this.props.children, {
            onClick: this.handleClick,
            onTouchStart: this.handleButtonPress,
            onTouchEnd: this.handleButtonRelease,
            onMouseDown: this.handleButtonPress,
            onMouseUp: this.handleButtonRelease,
            onMouseLeave: this.handleButtonRelease,
        });
    }
}
