import moment from "moment";

export default (datetime?: string | Date) => {
    if (!datetime) return '';
    const time = moment(datetime);
    if(moment().isSame(time, "day")) {
        return time.fromNow();
    }
    return time.format('MM D, yyyy h:i A');
}
