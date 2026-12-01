import type { ParentProps } from "solid-js";

export function Fact(props: ParentProps<{ label: string }>) {
  return (
    <div>
      <dt>{props.label}</dt>
      <dd>{props.children}</dd>
    </div>
  );
}
