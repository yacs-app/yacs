import React from "react";
import moment, { Moment } from "moment";

type Interval = ReturnType<typeof setInterval>;

interface IProps {
	value: Date | string | Moment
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
		if (this.date.diff(moment(), "day") === 0) {
			return this.setState({
				formatted: this.date.format("hh:mm A")
			})
		}
		this.setState({
			formatted: this.date.format("MMM D, hh:mm A")
		})
	}
	
	componentWillMount() {
		if (this.timer) {
			clearInterval(this.timer);	
		}
	}
	
	render() {
		return <span>{this.state.formatted}</span>;
	}
}