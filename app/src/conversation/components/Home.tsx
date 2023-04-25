import React from "react";
import styled from "styled-components";
import LogoIcon from "../../../assets/logo.svg";
import ShareFileIcon from "../../../assets/files-and-folders.svg";
import ChatIcon from "../assets/chat-icon.svg";
import ConnectIcon from "../../../assets/link.svg";

const Container = styled.div`
    color: #444;
    flex: 1 1 auto;
    align-items: center;
    display: flex;
    justify-content: space-between;
    overflow: auto;
    background: #fff;
    height: 100%;
    flex-direction: column;
    padding: 30px 0;
`;

const Content = styled.div`
    width: 200px;
`;

const Logo = styled(LogoIcon)`
    --size: 56px;
    height: var(--size);
    width: var(--size);
`;

const Brand = styled.span`
    font-weight: 400;
    font-size: 2.2em;
    color: teal;
    margin-left: 10px;
    transform: scaleY(1.4);
`;

const Story = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 40px;
    > div {
        font-weight: bold;
    }
`;

export default function Home() {
    return (
        <Container>
            <Content>
                <div className="row center middle">
                    <Logo />
                    <Brand>YACS</Brand>
                </div>
                <div className="text-center">
                    <small>Yet another chatting software.</small>
                </div>
                <div>
                    <Story>
                        <div>Connect</div>
                        <ConnectIcon height={100} />
                    </Story>
                    <Story>
                        <ShareFileIcon height={100} />
                        <div>Share files</div>
                    </Story>
                    <Story>
                        <div>And chat</div>
                        <ChatIcon height={100} />
                    </Story>
                </div>
            </Content>
            <div
                style={{
                    width: "100%",
                    textAlign: "right",
                    paddingRight: 80,
                    marginTop: 40,
                }}
            >
                Let's start with taping on little plus button sitting in the corner.
            </div>
        </Container>
    );
}
