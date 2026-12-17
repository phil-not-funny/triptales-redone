import { Control, FieldValues, Path } from "react-hook-form";
import MDEditor, { commands } from "@uiw/react-md-editor";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { DatePicker } from "../ui/datepicker";
import { DateRangePicker } from "../ui/daterangepicker";
import { Input } from "../ui/input";
import { SAFE_MARKDOWN } from "./MarkdownImplementation";
import { PasswordInput } from "./PasswordInput";
import { HTMLInputTypeAttribute } from "react";
import { Textarea } from "../ui/textarea";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

type FormInputProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
  type?: "text" | "date" | "dateRange" | "markdown" | "textarea";
  placeholder?: string;
  textType?: HTMLInputTypeAttribute | undefined;
  required?: boolean;
  className?: string;
  maxLength?: number;
  /** Earliest selectable day, for `type="date"`. */
  minDate?: Date;
  /** Latest selectable day, for `type="date"`. */
  maxDate?: Date;
};

export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  type = "text",
  placeholder,
  required = false,
  textType,
  className,
  maxLength,
  minDate,
  maxDate,
}: FormInputProps<T>) {
  const tCommon = useTranslations("Common");

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="gap-1!">
            {label}
            {required && <span className="text-destructive font-semibold">*</span>}
          </FormLabel>
          <FormControl>
            {type === "date" ? (
              <DatePicker {...field} minDate={minDate} maxDate={maxDate}>
                {tCommon("pickDate")}
              </DatePicker>
            ) : type === "dateRange" ? (
              <DateRangePicker
                value={field.value}
                onChange={field.onChange}
                formatDuration={(count) => tCommon("daysCount", { count })}
              >
                {tCommon("pickDateRange")}
              </DateRangePicker>
            ) : type === "markdown" ? (
              <MDEditor
                commands={commands
                  .getCommands()
                  .filter((i) => i.name !== "image" && i.name !== "comment")}
                className={cn(
                  "text-foreground leading-relaxed [--md-editor-background-color:transparent]! [&_.wmde-markdown]:bg-transparent!",
                  className,
                )}
                overflow={false}
                previewOptions={SAFE_MARKDOWN}
                {...field}
              />
            ) : type === "text" && textType === "password" ? (
              <PasswordInput
                {...field}
                placeholder={placeholder}
                className={className}
              />
            ) : type === "text" ? (
              <Input
                type={textType}
                {...field}
                maxLength={maxLength}
                placeholder={placeholder}
                className={className}
              />
            ) : type === "textarea" ? (
              <Textarea
                {...field}
                maxLength={maxLength}
                placeholder={placeholder}
                className={className}
              />
            ) : null}
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
