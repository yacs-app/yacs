import scheduler from "node-schedule";

export function daily(cb: () => void) {
    scheduler.scheduleJob("0 0 * * *", cb);
}
