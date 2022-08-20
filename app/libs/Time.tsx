import React from "react";
import moment, { Moment } from "moment";
type Interval = ReturnType<typeof setInterval>;

interface IProps {
    value: Date | string | Moment;
    style?: any;
}

interface IState {
    formatted: string;
}

export default class Time extends React.Component<IProps, IState> {
    static format(d: Moment | Date | string) {
        const current = moment();
        const date = moment(d);
        if (date.isSame(current, "day")) {
            return date.format("hh:mm A");
        }
        if (date.isSame(current.clone().subtract(1, "day"), "day")) {
            return `yesterday ${date.format("hh:mm a")}`;
        }
        if (date.isSame(current, "year")) {
            return date.format("MMM D hh:mm a");
        }
        return date.format("MMM D, YYYY hh:mm a");
    }

    timer?: Interval;

    date?: Moment;

    state = {
        formatted: "",
    };

    componentDidMount() {
        this.date = moment(this.props.value);
        this.setTime();
        if (this.timer) {
            clearInterval(this.timer);
        }
    }

    componentDidUpdate(prev: IProps) {
        if (this.props.value !== prev.value) {
            this.date = moment(this.props.value);
            this.setTime();
        }
    }

    setTime() {
        if (!this.date) {
            return;
        }
        this.setState({
            formatted: Time.format(this.date),
        });
    }

    render() {
        return <span style={this.props.style}>{this.state.formatted}</span>;
    }
}
