import { forwardRef } from "react";
import { useNavigate, useParams } from "react-router";

type Navigate = ReturnType<typeof useNavigate>;

export interface RouteProps<Param = Record<string, string>> {
  navigate: Navigate;
  params: Param;
}

export function withRouter(Comp: any, other = {}) {
  const Element = forwardRef<any, any>(function Element(props, ref) {
    const navigate = useNavigate();
    const params = useParams();
    return <Comp navigate={navigate} params={params} {...other} {...props} ref={ref} />;
  });
  return <Element />;
}
