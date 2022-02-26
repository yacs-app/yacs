import moment from "moment";
import scheduler from "node-schedule";
import User from "../../models/User";

scheduler.scheduleJob("0 8 * * *", async () => {
    for await (const user of User.find({
        email: { $exists: false },
        lastSeen: { $gt: moment().subtract(30, "days").toDate() }
    })) {
        // await user.destroy();
    }
});
