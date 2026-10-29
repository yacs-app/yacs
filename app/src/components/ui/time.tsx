import { memo, type CSSProperties } from "react";
import { format, isToday, isValid, isYesterday } from "date-fns";

export interface TimeProps {
  value: Date | string;
  style?: CSSProperties;
  className?: string;
}

function formatTime(value: Date | string) {
  const date = new Date(value);
  if (!isValid(date)) {
    return "";
  }
  if (isToday(date)) {
    return format(date, "h:mm a");
  }
  if (isYesterday(date)) {
    return `yesterday ${format(date, "h:mm aaa")}`;
  }
  return format(date, "MMM d, h:mm aaa");
}

function timestamp(value: Date | string) {
  return new Date(value).getTime();
}

export const Time = memo(
  function Time({ value, style, className }: TimeProps) {
    return (
      <span style={style} className={className}>
        {formatTime(value)}
      </span>
    );
  },
  (prev, next) =>
    prev.style === next.style && prev.className === next.className && timestamp(prev.value) === timestamp(next.value),
);
