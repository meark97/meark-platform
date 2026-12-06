import type { ComponentType } from "react";
import { ButtonDemo } from "./ButtonDemo";
import { ChoiceDemo } from "./ChoiceDemo";
import { DialogDemo } from "./DialogDemo";
import { InputDemo } from "./InputDemo";
import { SelectDemo } from "./SelectDemo";
import { TabsDemo } from "./TabsDemo";
import { ToastDemo } from "./ToastDemo";
import { TooltipDemo } from "./TooltipDemo";

export const COMPONENT_DEMOS: Record<string, ComponentType> = {
  "button": ButtonDemo,
  "input": InputDemo,
  "select": SelectDemo,
  "checkbox-radio": ChoiceDemo,
  "dialog": DialogDemo,
  "tabs": TabsDemo,
  "toast": ToastDemo,
  "tooltip": TooltipDemo,
};
