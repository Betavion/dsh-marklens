# MarkLens · Image notes for DSH

[简体中文](README.md) · **English** · [Download](https://github.com/Betavion/dsh-marklens/releases/tag/v0.1.0-beta.3) · [Report an issue](https://github.com/Betavion/dsh-marklens/issues) · [MIT](LICENSE)

Mark a location in the DeepSeek Harness (DSH) sidebar and write a note next to it. MarkLens adds **the original, a numbered guide and matching text** to the active composer. You decide when to send.

![Original landscape on the left. On the right a red circle marks the balloon, a blue arrow points to a cabin, and a purple rectangle encloses three trees.](docs/images/landscape.svg)

*Illustration, not a screenshot. The notes below go in the message body, not on top of the image.*

| Mark | Target | Example note |
| --- | --- | --- |
| ① | Balloon inside the red circle | Make the balloon pale yellow, keeping its stripes. |
| ② | Cabin at the blue arrow tip | Light up the windows. Leave the roof and walls unchanged. |
| ③ | Pines inside the purple rectangle | Remove only the tallest tree in the middle. Fill in the lake behind it. |

## 📦 Install

Third-party DSH Web plugin targeting `^0.3.0-rc.1`. Version **0.1.0-beta.3** has been installed and tried on the DSH `0.3.0-rc.1` Web profile. No extra server or API key is required.

### Install from npm (recommended)

Use the DSH plugin command to install from [npm](https://www.npmjs.com/package/dsh-marklens). No separate `npm install` is needed:

```sh
dsh plugin --profile web add dsh-marklens
```

To pin the beta version described here, use this command instead:

```sh
dsh plugin --profile web add dsh-marklens@0.1.0-beta.3
```

### Install from a local archive

Download `dsh-marklens-0.1.0-beta.3.tgz` from the [GitHub release](https://github.com/Betavion/dsh-marklens/releases/tag/v0.1.0-beta.3), then run this from the download directory:

```sh
dsh plugin --profile web add ./dsh-marklens-0.1.0-beta.3.tgz
```

Replace `web` if you use another profile. Installation affects all sessions in that profile. Follow the plugin manager's activation instructions. For local development you can also add a built checkout by its absolute path.

## 📍 Add your first note

1. **Open an image.** Right-click a loaded chat image or its enlarged view and choose **Annotate with MarkLens**. If the menu lacks a source session, confirm the target main session first. Close the lightbox to see the sidebar. For a workspace file, use the speech-bubble pencil in the preview toolbar.
2. **Mark a location.** Drag to draw or click once for a pin. For polygons click the vertices, then the first point or Enter. Type a note in place, use Shift+Enter for a new line, then Enter to finish. You can also skip the note.
3. **Review the marks.** Click a list row to find its shape. Press `V` to move or resize it. The palette edits the selected mark; choose a drawing tool again to set the next stroke. Toggle the eye to compare with the original.
4. **Add to the draft.** Include any overall instructions and select **Preview & add**. Check the mode and attachments, then choose **Add to draft**. Existing text, references and attachments stay in place. MarkLens does not send messages.

**Before the first message:** attach an image and look for **MarkLens** in the workspace row. In an existing conversation use **MarkLens · Images & drafts** beside the composer. The entry hides when there are no images or drafts.

## ✏️ Eight tools

![Rectangle, circle, ellipse, polygon, freehand, line, arrow and pin, from left to right.](docs/images/tools.svg)

| Intent | Tools | Spatial information |
| --- | --- | --- |
| Mark an area | Rectangle `R`, circle `C`, ellipse `E` | Opposite corners, or center and radii |
| Trace a contour | Polygon `P`, freehand `F` | Vertices, or bounding box and path samples |
| Show a boundary or direction | Line `L`, arrow `A` | Ordered endpoints and explicit arrow tip |
| Identify a precise detail | Pin `I` | Landing point |

Positions are measured from the original's top-left corner in both pixels and percentages. In an 800 × 480 image, `(600, 120)` means `(75%, 25%)`, independent of zoom or pan. See the [message format](docs/PROTOCOL.md).

## 💬 Choose what to add

| Mode | Adds | When to use it |
| --- | --- | --- |
| Full (default) | Original + guide PNG + notes | Image edits. An identical original in the draft is reused. |
| Guide | Guide PNG + notes | The original is already available. |
| Notes only | Numbers, coordinates and notes | Follow-ups or limited attachment capacity. |

Repeated imports append a new block rather than replacing an earlier one. Download the guide or copy the text from the preview. If clipboard access is blocked, copy the selected text manually.

<details>
<summary>More shortcuts, recovery and image limits</summary>

- Space-drag on the focused canvas, middle drag or `H` to pan. Ctrl/Cmd+wheel or pinch to zoom. Ctrl/Cmd+0 fits the image.
- Ctrl/Cmd+Z undoes a change or the last polygon vertex; add Shift to redo. Esc cancels drawing, Delete removes the selection.
- PNG, JPEG, WebP and GIF. Sources are limited to 32 MiB and 32 megapixels, subject to tighter browser and DSH limits. Animated images produce still guides. Dense labels may overlap.
- Wait for **Saved locally** before reloading. Completed edits are restored by session and image content. Undo history does not survive reloads. Export temporary edits before you leave.

</details>

## 🔒 Privacy

MarkLens does not overwrite the original or call third-party image services. Originals and edits stay in this site's IndexedDB, not synced across devices. Close the editor and delete individual drafts in **Images & drafts**. Uninstalling does not clear the cache.

**Importing is not sending.** DSH may start uploading attachments to the host on import. Originals retain metadata. This is not a redaction tool. See [data handling](docs/PRIVACY.md).

## 🛠️ Development

Use Node.js 22.13+ or 24, npm and tar. The browser bundle is checked in. React comes from DSH.

```sh
npm ci --ignore-scripts
npm run check
npm pack
```

[Contributing](CONTRIBUTING.md) · [Architecture](docs/ARCHITECTURE.md) · [Acceptance matrix](docs/ACCEPTANCE.md) · [Verification](docs/VERIFICATION.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

Released under the [MIT License](LICENSE). Retain the copyright and permission notice when redistributing.

## Community listing

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to index this repository and display its plugin information on the site.

Suggested category: UI & Experience (`interface`) · Interaction enhancements. This is a community directory, not an official DeepSeek service.
