# MarkLens v1 · model-facing format

One action appends one note block. The full mode supplies the unmodified source bytes (or reuses a matching composer attachment), a still PNG overlay and the block. Guide mode omits the original and says so. Text mode names the source without adding images. These are descriptive instructions, not a request to change unspecified regions.

Example in English, shortened to a single point:

```text
MarkLens v1 · v002
Source: 1600 × 900 px
Original (unmarked): "example.png"
Annotated guide: "example-marklens-v002.png"
Shapes and numbers on the guide locate the notes below. They are not part of the original image.
Source coordinates: (0, 0) at top left, x increases rightward and y downward. Percentages are of source width and height, respectively.

Overall notes:
  Keep the layout.

Annotations:
#1 · Pin · #EF4444
Pin location: (800, 450) px (50%, 50%)
Note:
  Is this label necessary?
```

- Use the number as the join key; color is a visual aid, not an instruction. Deleting a mark never renumbers surviving marks. Undoing an insertion does not make its ID available to a different mark.
- Coordinates are continuous points in the oriented, decoded source space. Right and bottom edges are width and height. Percentages are `x / width × 100` and `y / height × 100`, not viewport fractions. Bounding box corners, center and radius/radii, ordered polygon vertices, line endpoints, arrow tip or pin location are emitted according to type. Freehand uses a box and at most eight representative samples; see the PNG for the full path.
- Revision advances on content changes including typing and undo; it is not an export count. Pan and zoom do not advance it. Name collisions in the current composer receive an additional suffix. Importing a revision twice appends a new block after a visible warning.
- Full paths, local database keys, session identifiers and image bytes are never embedded by the formatter. File names and user text are included; inspect them before import.
