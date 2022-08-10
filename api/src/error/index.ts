export class ResponseError extends Error {
    body?: Record<string, string | number>;
    constructor(message: string | Partial<any>, public statusCode = 500) {
        super();
        if (typeof message === "string") {
            this.message = message;
        } else {
            this.body = message;
        }
    }
}
