import _ from "lodash";

const timers: Map<string, Timer> = new Map();

export type TimerCallback = (context: Timer) => void;
export type DebounceCallback = (...args: any[]) => any;
export class Timer {
    private nodeTimeout?: NodeJS.Timeout;

    private type: "interval" | "timeout";

    private debounceCallback?: DebounceCallback;

    private lDebounce?: any;

    constructor(private readonly id?: string) {
        this.type = "timeout";
    }

    debounce(callback: DebounceCallback, wait: number) {
        if (!this.lDebounce) {
            this.debounceCallback = callback;
            this.lDebounce = _.debounce(this.debounceExecute, wait);
        }
        return this.lDebounce;
    }

    clear() {
        if (!this.nodeTimeout) {
            return this;
        }
        if (this.type === "timeout") {
            clearTimeout(this.nodeTimeout);
        } else {
            clearInterval(this.nodeTimeout);
        }

        return this;
    }

    destroy() {
        this.clear();
        if (this.id) {
            timers.delete(this.id);
        }
    }

    interval(milliseconds: number, callback: TimerCallback) {
        this.nodeTimeout = setInterval(callback.bind(this, this), milliseconds);
        this.type = "interval";
        return this;
    }

    timeout(milliseconds: number, callback: TimerCallback) {
        this.nodeTimeout = setTimeout(() => {
            callback(this);
            // Delete timer when it is completed.
            if (this.id) {
                timers.delete(this.id);
            }
        }, milliseconds);
        this.type = "timeout";
        return this;
    }

    wait(milliseconds: number) {
        return new Promise<void>((res) => {
            this.nodeTimeout = setTimeout(() => {
                if (this.id) {
                    timers.delete(this.id);
                }
                res();
            }, milliseconds);
            this.type = "timeout";
        });
    }

    private debounceExecute = (...args: any) => {
        if (this.id) {
            timers.delete(this.id);
        }
        return this.debounceCallback!(...args);
    };
}

export default (id?: string): Timer => {
    if (!id) {
        return new Timer();
    }
    if (timers.has(id)) {
        return timers.get(id)!;
    }

    const t = new Timer(id);
    timers.set(id, t);
    return t;
};
