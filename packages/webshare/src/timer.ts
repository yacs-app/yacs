/* eslint-disable arrow-body-style */
export const sleep = (time: number) => {
    return new Promise((resolve) => {
        setTimeout(resolve, time);
    });
};
