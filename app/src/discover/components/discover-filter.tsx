/* eslint-disable react/jsx-props-no-spreading */
import { Box, Button, Checkbox, Dialog, Drawer, Fab, FormControlLabel, FormGroup, Slider } from "ui";
import { FilterList as Filter } from "ui/icons";
import React, { useState } from "react";
import { useAsync } from "react-use";
import styled from "styled-components";
import { fetchLabels } from "../../profile/profile.api";
import { IFilter } from "../discover.interfaces";

const Container = styled.div`
    position: absolute;
    bottom: 1rem;
    right: 1rem;
`;

interface IFilterProps {
    filters: IFilter;
    onChange(filters: IFilter): void;
}
export function DiscoverFilter(props: IFilterProps) {
    const [isSelecting, setSelecting] = useState(false);
    const handleChange = (arg: any) => {
        props.onChange(arg);
        setSelecting(false);
    };
    return (
        <Container>
            <Fab color="primary" onClick={() => setSelecting(true)}>
                <Filter />
            </Fab>
            <Dialog title="Set your desire match" fullWidth open={isSelecting} onClose={() => setSelecting(false)}>
                <Filters {...props} onChange={handleChange} />
            </Dialog>
        </Container>
    );
}

const FilterContainer = styled.div`
    padding: 0;
`;

function Filters(props: IFilterProps) {
    const labels = useAsync(fetchLabels, []);
    const [selected, setSelected] = useState(props.filters.label);
    const [distance, setDistance] = useState(props.filters.distance);
    const handleCheck = (checked: boolean, label: string) => {
        setSelected((x) => (checked ? [...x, label] : x.filter((y) => y !== label)));
    };
    const marks = [
        {
            value: 0.5,
            label: "0.5KM",
        },
        {
            value: 100,
            label: "100KM",
        },
    ];
    return (
        <FilterContainer>
            <FormGroup>
                <Box py={2} pt={3} px={2}>
                    <Slider
                        onChange={(e, v) => setDistance(v as number)}
                        marks={marks}
                        value={distance}
                        step={0.5}
                        min={0.5}
                        max={100}
                        valueLabelDisplay="on"
                        getAriaValueText={(v) => `${v}KM`}
                        style={{ marginTop: "0.4rem" }}
                    />
                </Box>
            </FormGroup>
            <FormGroup style={{ maxHeight: 240 }}>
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
            <div className="text-right">
                <Button onClick={() => props.onChange({ label: selected, distance })}>Apply</Button>
            </div>
        </FilterContainer>
    );
}
