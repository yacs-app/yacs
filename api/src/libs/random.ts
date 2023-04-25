import { v4 as uuid } from "uuid";

export async function randomId(exists: (code: string) => Promise<boolean>): Promise<string> {
    const code = uuid().substring(9, 14 + 9);
    if (await exists(code)) {
        return randomId(exists);
    }
    return code;
}
