# MarkLens for DeepSeek Harness

[简体中文](README.zh-CN.md) · [Acceptance matrix](docs/ACCEPTANCE.md) · [Verification status](docs/VERIFICATION.md)

MarkLens adds numbered visual feedback to a DSH Web conversation. Point to an icon with an arrow, outline a region, or pin an exact location. Write a note next to each mark, then review the images and text **before** adding them to the active composer. MarkLens never sends the message.

**Beta, not an official DSH plugin.** Targets `^0.3.0-rc.1`. The adapter was checked against 0.3.0-rc.1 source. Local installation was verified on the Web profile. Browser rendering and end-to-end composer interaction still need validation. No runtime npm dependencies, no separate server. MIT licensed.

## Install from a trusted local archive

Use the prebuilt archive for the intended profile. Installation changes that profile across sessions. For example, in a disposable test profile:

```sh
dsh plugin --profile demo add ./dsh-marklens-0.1.0-beta.3.tgz
```

Follow the plugin manager's activation instructions. For a linked checkout, build first and select its absolute directory in the DSH plugin manager. This beta is distributed locally; no registry availability is implied.

## Use

1. Open the context menu on a loaded chat image (including the enlarged view) and choose **Annotate with MarkLens**. If the menu lacks a source session, confirm the destination before the image is cached. Close the lightbox to see the sidebar. Alternatively use the speech-bubble pencil in a workspace preview, or **MarkLens → Images & drafts** beside the composer for unsent files and saved work. Before the first message, look for **MarkLens** in the workspace row.
2. Choose a tool. Drag to draw; click once for a pin. Click polygon vertices and finish at the starting point or press Enter. Enter confirms an inline note, Shift+Enter adds a line. Leave it blank if location alone is sufficient.
3. Select a shape to move or resize it, or click its row to locate it. The palette describes the selected mark; choose a drawing tool again to set the next stroke. Drag the divider to resize notes. Use the eye to compare against the original.
4. Add overall notes and choose **Preview & add**. Default: original + annotated PNG + numbered spatial notes. Other modes: guide and notes, or notes only. You can also download the guide or copy the text. If clipboard access is blocked, copy the selected text manually.
5. Check the composer and wait for any host uploads before sending. The existing draft is preserved. A second import appends, never updates a previous message.

Keys inside the editor: `V` select, `R` rectangle, `C` circle, `E` ellipse, `P` polygon, `F` freehand, `L` line, `A` arrow, `I` pin, `H` pan. Space-drag on the focused canvas or middle drag pans. Ctrl/Cmd+wheel or pinch zooms. Ctrl/Cmd+Z undoes (a vertex first), add Shift to redo. Esc cancels drawing, Delete removes a selection, Ctrl/Cmd+0 fits.

## Limits and local data

PNG, JPEG, WebP and GIF; 32 MiB and 32 megapixels per source, subject to tighter browser and DSH limits. The guide is a still image; an animated original is retained unchanged. External image URLs are not fetched. Use locally available images. Dense labels can overlap. The model must be able to read images for visual reasoning.

Source bytes and edits are saved in this browser's IndexedDB by session and content hash. Close the editor, then delete a draft from the composer library to clear its copy. Storage can be evicted. On import DSH can start uploading images **before** you send. See [privacy](docs/PRIVACY.md) and [message format](docs/PROTOCOL.md).

## Development

Use Node 22.13+ or 24 and npm. `npm ci --ignore-scripts`, `npm run check`, `npm pack`. The committed client bundle is rebuilt by CI. See [contributing](CONTRIBUTING.md) and [architecture](docs/ARCHITECTURE.md).
