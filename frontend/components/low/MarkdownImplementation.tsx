"use client";

import MDEditor from "@uiw/react-md-editor";

export const MarkdownOnly: React.FC<{source: string}> = ({source}) => {
  return (
    <MDEditor.Markdown
      source={source}
      className="text-foreground leading-relaxed bg-transparent!"
    />
  );
};