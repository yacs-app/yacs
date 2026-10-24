import { css } from "@emotion/react";

export const chatMessages = css`
  position: relative;
  overscroll-behavior: none;
  overflow-y: auto;
  padding: 16px 0 12px;
  display: flex;
  flex-direction: column-reverse;
  .chat-message-item {
    position: relative;
    padding: 3px 16px;
    white-space: pre-wrap;
    word-wrap: break-word;
    transition: background-color 0.2s;
    &.highlight,
    &.selected {
      background-color: rgb(13 148 136 / 0.12);
    }
  }
  .chat-message-item.info {
    text-align: center;
    padding-block: 10px;
    .chat-message-text {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgb(15 23 42 / 0.06);
      color: var(--mui-palette-text-secondary);
      font-size: 12px;
      font-weight: 500;
    }
  }
  .chat-message-item:not(.info) {
    .chat-message-text {
      display: inline-block;
      max-width: min(75%, 560px);
      padding: 9px 14px;
      font-size: 14.5px;
      line-height: 1.45;
      color: var(--mui-palette-text-primary);
      background: var(--mui-palette-background-paper);
      border-radius: 18px;
      border-bottom-left-radius: 6px;
      box-shadow:
        0 1px 2px rgb(15 23 42 / 0.06),
        0 0 0 1px rgb(15 23 42 / 0.04);
    }
    &.is-author {
      text-align: right;
      .chat-message-text {
        text-align: left;
        color: #fff;
        background: linear-gradient(135deg, #14b8a6, var(--mui-palette-primary-main));
        border-bottom-left-radius: 18px;
        border-bottom-right-radius: 6px;
        box-shadow: 0 4px 12px -6px rgb(13 148 136 / 0.6);
        a {
          color: inherit;
        }
      }
    }
    &.file .chat-message-text {
      color: var(--mui-palette-text-primary);
      background: var(--mui-palette-background-paper);
    }
  }
  .chat-message-item.image .chat-message-text {
    padding: 4px;
    img {
      display: block;
      border-radius: 14px;
    }
  }
`;
