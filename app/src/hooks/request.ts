import { useState, useEffect } from "react";
import qs from "qs";
import Axios from "axios";

export function useGet(url: string, params: Record<string, any>, runOn = []) {
  const [data, setData] = useState();
  const [isPending, setPending] = useState(false);
  async function fetch() {
    setPending(true);
    const response = await Axios.get(`${url}?${qs.stringify(params)}`);
    setPending(false);
    if (response.status === 200) {
      setData(response.data);
    }
  }

  useEffect(() => {
    fetch();
  }, runOn);

  return {
    isPending,
    data,
  };
}

export function usePost(url: string, params: Record<string, any>, runOn = []) {
  const [data, setData] = useState();
  const [isPending, setPending] = useState(false);
  async function fetch() {
    setPending(true);
    const response = await Axios.post(url, params);
    setPending(false);
    if (response.status === 200) {
      setData(response.data);
    }
  }

  useEffect(() => {
    fetch();
  }, runOn);

  return {
    isPending,
    data,
  };
}
