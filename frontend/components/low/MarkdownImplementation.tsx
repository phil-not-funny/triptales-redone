"use client";

import MDEditor, { type MDEditorProps } from "@uiw/react-md-editor";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

/**
 * Drops raw HTML and unsafe links, because posts are written by other users.
 * Has to run before the built-in plugins, they would turn raw HTML into elements.
 * No ids are prefixed (`clobber`): without raw HTML they only come from footnotes, which are prefixed already.
 */
export const SAFE_MARKDOWN: NonNullable<MDEditorProps["previewOptions"]> = {
  pluginsFilter: (type, plugins) =>
    type === "rehype"
      ? [[rehypeSanitize, { ...defaultSchema, clobber: [] }], ...plugins]
      : plugins,
};

export const MarkdownOnly: React.FC<{source: string}> = ({source}) => {
  return (
    <MDEditor.Markdown
      {...SAFE_MARKDOWN}
      source={source}
      className="text-foreground leading-relaxed bg-transparent!"
    />
  );
};
