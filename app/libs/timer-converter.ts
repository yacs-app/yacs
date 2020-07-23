export const timeConverter = (totalSec?: number): string => {
    if (!totalSec) {
        return "0:0";
    }
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec - (hours * 3600)) / 60);
    const seconds = totalSec - (hours * 3600) - (minutes * 60);
    if (hours === 0) {
        return `${minutes}:${seconds}`;
    }
    return `${hours}:${minutes}:${seconds}`;
};
