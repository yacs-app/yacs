import React from "react";
import App from "../components/App";
import { Dispatch } from "redux";
import { connect } from "react-redux";
import { login } from "../store/auth/action";

interface IProps {
    dispatch: any;
}

class AppContainer extends React.Component<IProps> {
    public componentDidMount() {
        this.props.dispatch(login());
    }

    public render() {
        return <App />;
    }
}

const mapDispatch = (dispatch: Dispatch) => ({ dispatch });
export default connect(null, mapDispatch)(AppContainer);
