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
	timer?: Interval;
	date?: Moment;
	state = {
		formatted: ""
	}
	
	static format(d: Moment | Date | string) {
		const date = moment(d);
		if (date.isSame(moment(), "day")) {
			return date.format("hh:mm A")
		}
		if (date.isSame(moment().subtract(1, "day"), "day")) {
			return `yesterday ${date.format("hh:mm a")}`;
		}
		return date.format("MMM D, hh:mm a")
	}
	
	componentDidMount() {
		this.date = moment(this.props.value);
		this.setTime();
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
			formatted: Time.format(this.date)
		});
	}
	
	componentWillMount() {
		if (this.timer) {
			clearInterval(this.timer);	
		}
	}
	
	render() {
		return <span style={this.props.style}>{this.state.formatted}</span>;
	}
}