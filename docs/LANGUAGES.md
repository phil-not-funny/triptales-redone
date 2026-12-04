# Languages

The UI texts live in `frontend/messages/<language>.json` (next-intl). This file tracks what is still missing per language.

| Language   | File      | Status              |
| ---------- | --------- | ------------------- |
| English    | `en.json` | Source, complete    |
| German     | `de.json` | Complete            |
| Dutch      | `nl.json` | Complete            |
| Hungarian  | `hu.json` | 55 keys open, 2 to check |

## Rules

- `en.json` is the source. A key missing in another language file falls back to the English text (`frontend/i18n/request.ts`).
- New keys go into `en.json` and into the languages being actively translated. For every other language, leave the key out of its file (no placeholder) and list it below with its English text.
- After translating a key, add it to the language file and remove it from the list below.

## Open work

### German (`de.json`)

Nothing open.

### Dutch (`nl.json`)

Nothing open.

### Hungarian (`hu.json`)

Missing in `hu.json` (shown in English until translated):

| Key                                   | English                                               |
| ------------------------------------- | ----------------------------------------------------- |
| `Pages.editPost`                      | Edit Post                                             |
| `PostControls.editPost`               | Edit this Post                                        |
| `Sorry.notAllowed`                    | You are not allowed to edit this post.                |
| `Forms.NewPostForm.edit.success`      | Post saved successfully!                              |
| `Forms.NewPostForm.edit.error`        | Failed to save post!                                  |
| `Forms.NewPostForm.edit.pictureError` | Post saved, but some pictures could not be uploaded.  |
| `Forms.NewPostForm.upload.saving`     | Saving your post …                                    |
| `Forms.DayForm.validation.descriptionTooLong` | The description must not be longer than {max, number} characters. |
| `Sidebar.languageUnavailable`         | Language not available yet                            |
| `Forms.NewPostForm.places` | Map of the whole trip |
| `Forms.NewPostForm.validation.placeNameRequired` | Every place needs a name. |
| `Forms.DayForm.places` | Where were you? |
| `Forms.DayForm.validation.placeNameRequired` | Every place needs a name. |
| `Forms.PlacePicker.search` | Search for a place |
| `Forms.PlacePicker.name` | Name of the place |
| `Forms.PlacePicker.hint` | Search for a place or click on the map. You can change the name afterwards. |
| `Forms.PlacePicker.nothingFound` | No places found. |
| `Forms.PlacePicker.searchFailed` | The search is not available right now. Click on the map instead. |
| `Forms.RouteForm.label` | Routes (.gpx files, e.g. from Komoot, Bergfex or Garmin) |
| `Forms.RouteForm.hint` | The line is public, including its start and end. Remove your home from it if necessary. |
| `Forms.RouteForm.invalid` | The file is not a GPX file with a route. |
| `Forms.RouteForm.tooLarge` | A route file must not be larger than 10 MB. |
| `Forms.RouteForm.tooMany` | A post can have up to {max, number} routes. |
| `Forms.NewPostForm.routes` | Routes of the whole trip (.gpx) |
| `Forms.PlacePicker.overviewHint` | Everything from your days is already on the map. Search or click here only for places that belong to no single day. |
| `Map.fullscreen` | Show in full screen |
| `Map.exitFullscreen` | Leave full screen |
| `Map.wholeTrip` | Whole trip |
| `Map.legend` | Places and routes by day |
| `Map.showOnly` | Show only this on the map |
| `Map.showAll` | Show everything on the map |
| `Map.title` | Map |
| `Map.unavailable` | The map could not be loaded. |
| `Map.zoomHelp` | Use Ctrl + scroll to zoom the map |
| `Map.zoomHelpMac` | Use ⌘ + scroll to zoom the map |
| `Map.moveHelpMobile` | Use two fingers to move the map |
| `Map.zoomIn` | Zoom in |
| `Map.zoomOut` | Zoom out |
| `Sidebar.unreadCount` | {count, plural, one {# unread notification} other {# unread notifications}} |
| `Inbox.title` | Inbox |
| `Inbox.empty` | You're all caught up. |
| `Inbox.loadError` | Notifications could not be loaded. Please try again later. |
| `Inbox.readError` | Notifications could not be marked as read. Please try again later. |
| `Inbox.new` | New |
| `Inbox.someone` | Someone |
| `Inbox.viewProfile` | View {name}'s profile |
| `Inbox.follow` | {name} started following you. |
| `Inbox.yourPost` | your post |
| `Inbox.yourPostContext` | your post |
| `Inbox.postLike` | {name} liked &lt;post&gt;{postTitle}&lt;/post&gt;. |
| `Inbox.postComment` | {name} commented on &lt;post&gt;{postTitle}&lt;/post&gt;. |
| `Inbox.commentLike` | {name} liked your comment on &lt;post&gt;{postTitle}&lt;/post&gt;. |
| `Inbox.commentReply` | {name} replied to your comment on &lt;post&gt;{postTitle}&lt;/post&gt;. |
| `Inbox.verify` | Your account has been verified. |
| `Inbox.noVerify` | Your account verification has been removed. |

To check:

- `Footer.on` is still the English `"on"` (in "Homepage Picture by NEOM **on** Unsplash"). Check whether the Hungarian sentence needs a different word or word order.
- `Forms.NewPostForm.pictureError` and `Forms.NewPostForm.upload.uploading`, `.processing`, `.failed` still say "picture", English now says "file" because routes are uploaded as well.
