import jwt from "jsonwebtoken";
const key = "lfsafsdafsda fjsdah fjiasilhf asjid";

interface IPayload {
    sub: string;
    iat: number;
    auth?: boolean;
}

export const sign = (data: IPayload) => {
    return jwt.sign(data, key);
};

export const verify = (token: string): IPayload => {
    return jwt.verify(token, key) as IPayload;
};
