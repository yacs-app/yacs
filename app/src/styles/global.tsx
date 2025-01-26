import { Global as GlobalCSS, css } from "@emotion/react";
import { pallets } from "./colors";

const styles = css`
  * {
    border: 0 solid ${pallets.gray.light};
  }
`;

export function Global() {
  return (
    <>
      <GlobalCSS styles={styles} />
    </>
  );
}
