import React, { useState } from "react";
import { IUser } from "../../../store/user/types";
import styled from "styled-components";
import {
    Card, CardContent, CardMedia, Grid, Typography
} from "@material-ui/core";
import { Button } from "../../../components/ui/button";
import avatarMale from "../../../assets/avatar-male.webp";
import { useHistory } from "react-router-dom";
import { connect } from "../discover.api";
import { Alert } from "@material-ui/lab";
import StyleBadge from "../../../components/StyleBadge";

const Container = styled.div`
    padding: 0.5rem 1rem;
`;

const About = styled(Typography)`
    /* background-color: rgba(0, 0, 0, 0.4); */
`;

const Content = styled(CardContent)`
    position: relative;
`;

const Name = styled.div`
    background-color: rgba(0, 0, 0, 0.3);
    position: absolute;
    color: #fff;
    width: 100%;
    bottom: 0;
    padding: 1rem;
    font-size: 1rem;
    font-weight: 500;
`;

interface IProps {
    user: IUser;
}
export function DiscoverProfile({ user }: IProps) {
    const router = useHistory();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>();
    const handleSend = async () => {
        setError(undefined);
        setLoading(true);
        try {
            const conversation = await connect(user._id);
            router.push(`/${conversation._id}`);
        } catch (err: any) {
            setError(err.message);
        }
        setLoading(false);
    };
    return (
        <Container>
            <Card>
                <div style={{ position: "relative" }}>
                    <CardMedia component="img" image={user.photo?.large ?? avatarMale} alt={user.name} />
                    <Name>{user.name}</Name>
                </div>
                <Content>
                    <About variant="body2">{user.about}</About>
                    {error && <Alert severity="error">{error}</Alert>}
                    <Grid container justify="space-between" alignItems="center">
                        <Grid item>
                            {user.isOnline ? (
                                <StyleBadge
                                    overlap="circle"
                                    anchorOrigin={{
                                        vertical: "top",
                                        horizontal: "right"
                                    }}
                                    variant="dot"
                                >
                                    <span style={{ color: "#555", paddingRight: "0.6rem" }}>Online</span>
                                </StyleBadge>
                            ) : (
                                <span style={{ color: "#555" }}>Offline</span>
                            )}
                        </Grid>
                        <Grid>
                            <Button onClick={handleSend} color="primary" loading={loading} size="small">
                                send
                            </Button>
                        </Grid>
                    </Grid>
                </Content>
            </Card>
        </Container>
    );
}
