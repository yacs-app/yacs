import React from "react";
import { format, isToday, isValid, isYesterday } from "date-fns";

type Interval = ReturnType<typeof setInterval>;

export interface TimeProps {
  value: Date | string;
  style?: any;
}

interface IState {
  formatted: string;
}

export class Time extends React.Component<TimeProps, IState> {
  static format(d: Date | string) {
    const date = new Date(d);
    if (!isValid(date)) {
      return "";
    }
    if (isToday(date)) {
      return format(date, "h:mm a");
    }
    if (isYesterday(date)) {
      return `yesterday ${format(date, "h:mm aaa")}`;
    }
    return format(date, "MMM d, h:mm aaa");
  }

  timer?: Interval;

  date?: Date;

  state = {
    formatted: "",
  };

  componentDidMount() {
    this.date = new Date(this.props.value);
    this.setTime();
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  componentDidUpdate(prev: TimeProps) {
    if (this.props.value !== prev.value) {
      this.date = new Date(this.props.value);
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
