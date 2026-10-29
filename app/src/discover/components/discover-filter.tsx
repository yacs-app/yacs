import { Button, Checkbox, Dialog, FormControlLabel, FormGroup, Slider } from "src/components/ui";
import { FilterList as Filter } from "src/components/icons";
import { useState } from "react";
import { useAsync } from "react-use";
import { fetchLabels } from "../../profile/profile.api";
import type { IFilter } from "../discover.interfaces";

interface IFilterProps {
  filters: IFilter;
  onChange(filters: IFilter): void;
}
export function DiscoverFilter(props: IFilterProps) {
  const [isSelecting, setSelecting] = useState(false);
  function handleChange(arg: any) {
    props.onChange(arg);
    setSelecting(false);
  }
  return (
    <>
      <Button variant="outlined" startIcon={<Filter />} onClick={() => setSelecting(true)}>
        Filters{props.filters.label.length > 0 && ` (${props.filters.label.length})`}
      </Button>
      <Dialog title="Set your desire match" fullWidth open={isSelecting} onClose={() => setSelecting(false)}>
        <Filters {...props} onChange={handleChange} />
      </Dialog>
    </>
  );
}

function Filters(props: IFilterProps) {
  const labels = useAsync(fetchLabels, []);
  const [selected, setSelected] = useState(props.filters.label);
  const [distance, setDistance] = useState(props.filters.distance);
  function handleCheck(checked: boolean, label: string) {
    setSelected((x) => (checked ? [...x, label] : x.filter((y) => y !== label)));
  }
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
    <div>
      <FormGroup>
        <div className="px-4 pt-6 pb-4">
          <Slider
            onChange={(_, v) => setDistance(v as number)}
            marks={marks}
            value={distance}
            step={0.5}
            min={0.5}
            max={100}
            valueLabelDisplay="on"
            getAriaValueText={(v) => `${v}KM`}
            className="mt-1.5"
          />
        </div>
      </FormGroup>
      <FormGroup className="max-h-60 flex-nowrap! overflow-y-auto">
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
    </div>
  );
}
