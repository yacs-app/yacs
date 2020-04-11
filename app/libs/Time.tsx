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
		this.timer = setInterval(() => {
			this.setTime();
		}, 1000);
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
			formatted: this.date.format("M d, Y")
		})
	}
	
	componentWillMount() {
		if (this.timer) {
			clearInterval(this.timer);	
		}
	}
	
	render() {
		return this.state.formatted;
	}
}