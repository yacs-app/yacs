import { css } from "@emotion/react";

export const swipeable = css`
  .swipeable-list-item {
    position: relative;
    overflow: hidden;
    flex-shrink: 0;
    width: 100%;
  }
  .swipeable-list-item__content-right {
    position: absolute;
    opacity: 0;
    padding-left: 15px;
    bottom: 25px;
    color: var(--mui-palette-primary-main);
    font-weight: 600;
    &.swipeable-list-item__content-right--return {
      transition:
        transform 0.3s,
        opacity 0.3s;
    }
  }
`;
