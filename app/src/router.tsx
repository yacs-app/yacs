import { useNavigate, useParams } from "react-router";

type Navigate = ReturnType<typeof useNavigate>;

export interface RouteProps<Param = Record<string, string>> {
    navigate: Navigate;
    params: Param;
}

export function withRouter(Comp: any, other = {}) {
    function Element() {
        const navigate = useNavigate();
        const params = useParams();
        return <Comp navigate={navigate} params={params} {...other} />;
    }
    return <Element />;
}
