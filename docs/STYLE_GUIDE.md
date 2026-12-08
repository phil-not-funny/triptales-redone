# Text Color Style Guide

Use the same color for the same text role across the app. Prefer semantic
Tailwind colors over fixed gray shades so text follows the active theme.

## Text roles

| Use case | Color | Guidance |
| --- | --- | --- |
| Default body copy, form labels, and normal text | `text-foreground` | The default choice when text has no more specific role. |
| Page titles, section headings, names, and other emphasized content | `text-foreground` | Establish hierarchy with size and weight, not a different gray. |
| Supporting details, metadata, timestamps, hints, and secondary labels | `text-muted-foreground` | Use consistently for text that is useful but visually subordinate. |
| Placeholder text | `placeholder:text-muted-foreground` | Keep placeholders distinct from entered values. |
| Navigation links and brand-accent headings | `text-primary-dark` | Use for navigation, footer links, and branded headings; keep links underlined or otherwise identifiable without relying on color alone. This token adapts for dark mode. |
| Entity links shown as part of content (for example author names) | `text-foreground` | Keep names consistent with primary content; underline on hover/focus so they remain recognizable as links. |
| Validation errors and destructive actions | `text-destructive` | Use only for errors or destructive meaning, not general emphasis. |
| Text on a semantic primary or secondary surface | `text-primary-foreground` or `text-secondary-foreground` | Pair with the corresponding semantic background token. |
| Text on a dark image, video, or dark overlay | `text-white` | Use only when the background is reliably dark; add an overlay if needed. |
| Decorative brand icons | `text-primary-saturated` | Reserve for non-essential icons. Do not use for text on a light background. |

## Rules

1. Choose a role from the table; do not pick a gray by eye for an individual
   component.
2. Use `text-foreground` for primary content and `text-muted-foreground` for
   secondary content. A title or username does not need a different color just
   because it appears in a different component.
3. Keep semantic states semantic: errors use `text-destructive`, and disabled
   controls should use the existing disabled treatment rather than looking like
   ordinary secondary text.
4. Do not use `text-gray-*`, `text-slate-*`, or similar fixed palette classes
   for ordinary interface text. They bypass the theme and can become
   inconsistent in dark mode. The same applies to hard-coded text colors in
   CSS. Fixed black/white is acceptable only for controls on a deliberately
   fixed-color surface, such as the white buttons over the dark image viewer.
5. Brand green is not automatically a readable text color. Check foreground
   and background contrast for the actual size and weight; use at least 4.5:1
   for normal text and 3:1 for large text. Never communicate a state by color
   alone.
6. When a role is not covered above, use `text-foreground` by default. Add a
   new semantic token only when a distinct role is needed across multiple
   components.

## Examples

```tsx
<h2 className="text-foreground text-xl font-semibold">Comments</h2>
<p className="text-foreground">The main content goes here.</p>
<span className="text-muted-foreground text-sm">Posted yesterday</span>
<a className="text-primary-dark underline decoration-current underline-offset-2">
  View profile
</a>
<p className="text-destructive text-sm">This field is required.</p>
```

The shadcn tokens (`background`, `foreground`, `card`, `popover`, `primary`,
`secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`,
`chart-*`, and `sidebar-*`, including each foreground counterpart) are mapped
in `frontend/app/globals.css` through Tailwind's `@theme inline` block. Define
their values in both `:root` and `.dark`; keep foreground/background pairs
contrast-checked when changing them. The app uses `bg-surface` as the clearer
utility name for the shadcn `background` token, preserving the expected
underlying variable for shadcn compatibility. The brand text token
`primary-dark` is also theme-aware in that file.

## Background and surface colors

| Surface use case | Background | Foreground/border |
| --- | --- | --- |
| App/page canvas and default surface | `bg-surface` | `text-foreground` |
| Cards and standalone panels | `bg-card` | `text-card-foreground`, `border-border` |
| Popovers and menus | `bg-popover` | `text-popover-foreground`, `border-border` |
| Subtle grouped areas, metadata strips, and progress tracks | `bg-muted` | `text-muted-foreground`; the muted surface should remain visibly distinct from `bg-surface`. |
| Hovered or selected neutral controls | `bg-accent` | `text-accent-foreground` |
| Primary action or selected brand state | `bg-primary` | `text-primary-foreground` |
| Destructive action/state | `bg-destructive` | `text-destructive-foreground` |
| Sidebar and its controls | `bg-sidebar`, `bg-sidebar-accent` | Matching `text-sidebar-*` tokens and `border-sidebar-border` |
| Modal backdrop or image-viewer dimmer | `bg-black/50` or an intentional stronger overlay | Keep foreground controls high contrast |

Use the same surface token for the same component role across routes. Prefer
`bg-card` over explicit white on cards, `bg-muted` over gray fills on supporting
sections, and semantic border tokens over fixed gray borders. Avoid fixed
`bg-white`, `bg-gray-*`, `bg-neutral-*`, and `bg-green-*` in ordinary UI;
reserved fixed colors are appropriate only for deliberately fixed-color
content such as the white controls over the dark image viewer. Do not use
`bg-transparent` as a replacement for a required surface.

Avatar fallbacks are a deliberate exception: use `bg-gray-200 text-gray-700`
(`dark:bg-gray-700 dark:text-gray-100`) to keep the empty avatar placeholder
neutral and recognizable, rather than treating it as a general muted surface.
These are set once in `components/ui/avatar.tsx`.

## Form widths

Page-level forms should use `w-full max-w-4xl px-3 md:px-0` so forms such as
post creation/editing and settings share the same maximum width and horizontal
gutters. Keep individual fields full width within that container; use grids or
other internal layout for grouped controls instead of changing the page-level
form width.
