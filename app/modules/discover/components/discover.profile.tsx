import React, { useState } from "react";
import { IUser } from "../../../store/user/types";
import styled from "styled-components";
import {
    Avatar,
    Card,
    CardContent,
    CardMedia,
    Grid,
    ListItem,
    ListItemAvatar,
    ListItemText,
    Typography
} from "@material-ui/core";
import { Button } from "../../../components/ui/button";
import avatarMale from "../../../assets/avatar-male.webp";
import { Link, useHistory } from "react-router-dom";
import { connect } from "../discover.api";
import { Alert } from "@material-ui/lab";
import StyleBadge from "../../../components/StyleBadge";
import { Text } from "../../../components/ui/text";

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
    return (
        <ListItem button onClick={handleProfile}>
            <ListItemAvatar style={{ minWidth: 120 }}>
                <Avatar style={{ height: 100, width: 100 }} alt={user.name} src={user.photo?.large ?? avatarMale} />
            </ListItemAvatar>
            <ListItemText primary={user.name} secondary={user.about} />
        </ListItem>
    );
}
