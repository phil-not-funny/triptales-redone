import { PropsWithChildren } from "react";

type SearchResultSectionProps = PropsWithChildren<{
  title: string;
  count: number;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}>;

/**
 * Titled block that keeps one kind of search result visually apart from the others.
 */
const SearchResultSection: React.FC<SearchResultSectionProps> = ({
  title,
  count,
  icon: Icon,
  children,
}) => (
  <section className="w-full">
    <h2 className="text-foreground mb-4 flex items-center gap-2 border-b border-border pb-3 text-xl font-semibold">
      <Icon className="text-muted-foreground h-5 w-5" />
      {title}
      <span className="rounded-full bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">
        {count}
      </span>
    </h2>
    {children}
  </section>
);

export default SearchResultSection;
