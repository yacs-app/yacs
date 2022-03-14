import { Button, Drawer, IconButton } from "@material-ui/core";
import { FilterList as Filter } from "@material-ui/icons";
import React, { useState } from "react";
import styled from "styled-components";

const Container = styled.div`
    position: absolute;
    bottom: 1rem;
    right: 1rem;
`;

export function DiscoverFilter() {
    const [isSelecting, setSelecting] = useState(false);
    return (
        <Container>
            <IconButton color="primary" onClick={() => setSelecting(true)}>
                <Filter />
            </IconButton>
            <Drawer anchor="bottom" open={isSelecting} onClose={() => setSelecting(false)}>
                <Filters />
            </Drawer>
        </Container>
    );
}

interface IFiltersProps {}
function Filters(props: IFiltersProps) {
    return (
        <div>
            <Button>Apply</Button>
        </div>
    );
}
