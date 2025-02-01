import { css } from "@emotion/react";

export const photoPage = css`
  color: #fff;
  height: 100%;
  width: 100%;
  position: absolute;
  background-color: #000;
  z-index: 101;
  .photo-container {
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: auto;
    height: 100%;
  }
  header.photo-header,
  footer.photo-footer {
    top: 0;
    left: 0;
    right: 0;
    position: absolute;
    padding: 5px;
    z-index: 10;
    background: rgba($color: #000000, $alpha: 0.5);
  }
  footer.photo-footer {
    text-align: right;
    top: auto;
    bottom: 0;
  }
`;
