import { useState, useEffect } from "react";
import qs from "qs";
import Axios from "axios";

export const useGet = (url: string, params: Record<string, any>, runOn = []) => {
    const [data, setData] = useState();
    const [isPending, setPending] = useState(false);
    const fetch = async () => {
        setPending(true);
        const response = await Axios.get(`${url}?${qs.stringify(params)}`);
        setPending(false);
        if (response.status === 200) {
            setData(response.data);
        }
    };

    useEffect(() => {
        fetch();
    }, runOn);

    return {
        isPending,
        data,
    };
};

export const usePost = (url: string, params: Record<string, any>, runOn = []) => {
    const [data, setData] = useState();
    const [isPending, setPending] = useState(false);
    const fetch = async () => {
        setPending(true);
        const response = await Axios.post(url, params);
        setPending(false);
        if (response.status === 200) {
            setData(response.data);
        }
    };

    useEffect(() => {
        fetch();
    }, runOn);

    return {
        isPending,
        data,
    };
};
