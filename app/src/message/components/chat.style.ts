import { css } from "@emotion/react";

export const chatFooter = css`
  box-shadow: 0px -2px 2px rgba(0, 0, 0, 0.1);
  z-index: 10;
`;

export const chatMessages = css`
  position: relative;
  overscroll-behavior: none;
  background-color: rgba(#fff, 0.5);
  flex: 1 1 auto;
  min-height: 50px;
  overflow-y: auto;
  padding: 20px 0.5rem;
  display: flex;
  flex-direction: column-reverse;
  .chat-message-item {
    position: relative;
    padding: 7px 0.5rem;
    white-space: pre-wrap;
    word-wrap: break-word;
    transition: background-color 0.2s;
    &.highlight,
    &.selected {
      background-color: #9ac7ab82;
    }
    time {
      font-size: 0.8em;
      color: rgba(#333, 0.5);
    }
  }
  .chat-message-item.info {
    text-align: center;
    color: rgba(#000, 0.3);
    .chat-message-text {
      box-shadow: none;
    }
  }
  .chat-message-item:not(.info) {
    .chat-message-text {
      padding: 8px 12px;
      color: #333;
      border: 1px solid #e4e4e4;
      border-radius: 15px;
      border-bottom-left-radius: 0;
      max-width: 80%;
      background: #c6e2e2;
      display: inline-block;
    }
    &.is-author {
      text-align: right;
      .chat-message-text {
        border-bottom-right-radius: 0;
        border-bottom-left-radius: 15px;
        background: #e4e4e4;
      }
    }
    &.file {
      .chat-message-text {
        background: #fff;
      }
    }
  }
  .chat-message-item.image {
    img {
      border-radius: 13px;
    }
    .chat-message-text {
      padding: 5px;
    }
  }
  .tr-message-enter {
    transform: scaleY(0.8);
    transform-origin: bottom;
  }
  .tr-message-enter-active {
    transition: all 0.3s;
    transform: scaleY(1);
  }
`;
