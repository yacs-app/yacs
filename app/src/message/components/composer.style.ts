import { css } from "@emotion/react";

export const compose = css`
  position: relative;
  .composer-action-container {
    position: absolute;
    right: 0px;
    bottom: 0px;
    top: 0px;
    display: flex;
    align-items: center;
  }
  textarea {
    display: block;
    border: none;
    font-family: inherit;
    width: 100%;
    font-size: 1rem;
    resize: none;
    outline: none;
    background: none;
    padding: 16px 48px;
    padding-left: 72px;
    &:nth-child(2) {
      display: block;
      transition:
        background-color 0.3s,
        height 0.1s;
      background-color: #eeeeee;
      margin: 0;
    }
    &:focus {
      background-color: #fff;
    }
  }
`;
