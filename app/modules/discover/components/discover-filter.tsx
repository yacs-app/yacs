import {
    Button, Checkbox, Drawer, Fab, FormControlLabel, FormGroup
} from "@material-ui/core";
import { FilterList as Filter } from "@material-ui/icons";
import React, { useState } from "react";
import { useAsync } from "react-use";
import styled from "styled-components";
import { fetchLabels } from "../../profile/profile.api";

const Container = styled.div`
    position: absolute;
    bottom: 1rem;
    right: 1rem;
`;

export function DiscoverFilter() {
    const [isSelecting, setSelecting] = useState(false);
    return (
        <Container>
            <Fab color="primary" onClick={() => setSelecting(true)}>
                <Filter />
            </Fab>
            <Drawer anchor="bottom" open={isSelecting} onClose={() => setSelecting(false)}>
                <Filters />
            </Drawer>
        </Container>
    );
}

interface IFiltersProps {}
function Filters(props: IFiltersProps) {
    const labels = useAsync(fetchLabels, []);
    return (
        <div>
            <FormGroup>
                {labels.value?.map((label) => (
                    <FormControlLabel key={label} label={label} control={<Checkbox value={label} />} />
                ))}
            </FormGroup>
            <Button>Apply</Button>
        </div>
    );
}
