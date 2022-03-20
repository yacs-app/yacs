import React, { useState } from "react";
import { IUser } from "../../user/types";
import styled from "styled-components";
import {
    Avatar, CardContent, CardMedia, Grid, ListItem, ListItemAvatar, ListItemText, Typography
} from "@material-ui/core";
import { Button } from "../../../components/ui/button";
import avatarMale from "../../../assets/avatar-male.webp";
import { Link, useHistory } from "react-router-dom";
import { connect } from "../discover.api";
import { Alert } from "@material-ui/lab";
import StyleBadge from "../../../components/StyleBadge";
import { Text } from "../../../components/ui/text";
import Time from "../../../libs/Time";

const Container = styled.div`
    padding: 0.5rem 1rem;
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
    const handleProfile = () => {
        router.push(`/discover/${user._id}`);
    };
    const secondary = (
        <>
            <div>{user.about}</div>
            <div>
                <strong>
                    {formatDistance(user.distance)}
                    KM
                </strong>
                {" "}
                away
            </div>
            <div>{user.isOnline ? "Online" : <Time value={user.lastSeen} />}</div>
        </>
    );
    return (
        <ListItem button onClick={handleProfile}>
            <ListItemAvatar style={{ minWidth: 120 }}>
                <Avatar style={{ height: 100, width: 100 }} alt={user.name} src={user.photo?.large ?? avatarMale} />
            </ListItemAvatar>
            <ListItemText primary={user.name} secondary={secondary} secondaryTypographyProps={{ component: "div" }} />
        </ListItem>
    );
}

const formatDistance = (d) => (Math.round(d * 100) / 100).toFixed(2);
