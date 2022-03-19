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

interface IFilterProps {
    filters: string[];
    onChange(filters: string[]): void;
}
export function DiscoverFilter(props: IFilterProps) {
    const [isSelecting, setSelecting] = useState(false);
    return (
        <Container>
            <Fab color="primary" onClick={() => setSelecting(true)}>
                <Filter />
            </Fab>
            <Drawer anchor="bottom" open={isSelecting} onClose={() => setSelecting(false)}>
                <Filters {...props} />
            </Drawer>
        </Container>
    );
}

const FilterContainer = styled.div`
    padding: 1rem;
`;

function Filters(props: IFilterProps) {
    const labels = useAsync(fetchLabels, []);
    const [selected, setSelected] = useState(props.filters);
    const handleCheck = (checked: boolean, label: string) => {
        setSelected((x) => (checked ? [...x, label] : x.filter((y) => y !== label)));
    };
    return (
        <FilterContainer>
            <FormGroup>
                {labels.value?.map((label) => (
                    <FormControlLabel
                        checked={selected.includes(label)}
                        key={label}
                        label={label}
                        onChange={(e: any) => handleCheck(e.target.checked, label)}
                        control={<Checkbox value={label} />}
                    />
                ))}
            </FormGroup>
            <Button onClick={() => props.onChange(selected)}>Apply</Button>
        </FilterContainer>
    );
}
