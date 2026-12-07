import type { ComponentType } from "react";
import { AlertDemo } from "./AlertDemo";
import { AvatarDemo } from "./AvatarDemo";
import { BadgeDemo } from "./BadgeDemo";
import { ButtonDemo } from "./ButtonDemo";
import { ChoiceDemo } from "./ChoiceDemo";
import { DialogDemo } from "./DialogDemo";
import { DropdownDemo } from "./DropdownDemo";
import { InputDemo } from "./InputDemo";
import { PaginationDemo } from "./PaginationDemo";
import { ProgressDemo } from "./ProgressDemo";
import { SelectDemo } from "./SelectDemo";
import { SliderDemo } from "./SliderDemo";
import { SwitchDemo } from "./SwitchDemo";
import { TabsDemo } from "./TabsDemo";
import { ToastDemo } from "./ToastDemo";
import { TooltipDemo } from "./TooltipDemo";

export const COMPONENT_DEMOS: Record<string, ComponentType> = {
  "button": ButtonDemo,
  "input": InputDemo,
  "select": SelectDemo,
  "switch": SwitchDemo,
  "slider": SliderDemo,
  "checkbox-radio": ChoiceDemo,
  "dialog": DialogDemo,
  "dropdown": DropdownDemo,
  "tabs": TabsDemo,
  "pagination": PaginationDemo,
  "toast": ToastDemo,
  "tooltip": TooltipDemo,
  "alert": AlertDemo,
  "progress": ProgressDemo,
  "badge": BadgeDemo,
  "avatar": AvatarDemo,
};
