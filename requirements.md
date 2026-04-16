# Isometric Markdown Editor – Initial Requirements

## 1. Purpose and Vision

Build a browser-based tool that takes a semi-structured Markdown file as input and renders an **editable, draggable isometric 3D-like SVG diagram**.

The tool should:
- Let users describe scenes (rooms, blocks, objects) in Markdown.
- Convert Markdown into a structured scene model.
- Render that scene as an isometric SVG view.
- Allow direct manipulation of objects in the SVG (drag, select, inspect).
- Support exporting both the visual diagram (SVG/PNG) and the underlying definitions (Markdown/JSON).

---

## 2. High-Level User Workflow

1. User opens the app and loads or pastes a Markdown document.
2. The app parses the Markdown and validates it against a defined “isometric DSL” subset.
3. A scene is generated from the parsed data and rendered in an isometric SVG viewport.
4. The user can:
   - Select and drag objects in the isometric view.
   - Inspect and edit object properties in a side panel.
   - Edit the Markdown directly in a source editor pane.
5. The user can save:
   - Canonicalized Markdown representing the scene.
   - Scene JSON for programmatic use.
   - SVG (and later PNG) of the current view.

---

## 3. Scope – v1

### In Scope

- Single-document, single-scene editing.
- Simple, constrained Markdown dialect for scene definition.
- Core primitives:
  - Box/cuboid (width, depth, height).
  - Plane (floor/wall, no height).
  - Label attached to an object.
  - Grouping (e.g. “room” containing other objects).
- Basic isometric projection (no perspective).
- SVG-based rendering:
  - Static rendering of all objects.
  - Object-level selection and hover states.
  - Dragging objects in at least one plane (top plane to start).
- Snapping:
  - Grid-based snapping on drag.
- Validation:
  - Parse errors and validation errors surfaced to the user.
- Export:
  - Canonical Markdown.
  - Scene JSON.
  - SVG.

### Out of Scope (for v1)

- Arbitrary meshes or complex geometry.
- True 3D engine or perspective camera.
- Connectors/links between objects.
- Multi-document projects.
- Collaboration (multi-user, real-time).
- Version history and advanced undo/redo (basic undo/redo is desirable but can be later).

---

## 4. Core Concepts and Data Model (Draft)

### 4.1 Scene Model

The internal scene model is the single source of truth for rendering and interaction.

**Scene**
- `version: string` – schema version (e.g. `"1.0"`).
- `units: "m" | "cm" | "grid"` – measurement unit.
- `camera`:
  - `scale: number` – zoom/scale factor.
- `objects: SceneObject[]` – flat list of all objects.

**SceneObject**
- `id: string` – unique identifier.
- `kind: "box" | "plane" | "group"`.
- `name?: string` – human-readable label.
- `position`:
  - `x: number` – horizontal coordinate.
  - `y: number` – depth coordinate.
  - `z: number` – vertical coordinate.
- `size?`:
  - `width: number`.
  - `depth: number`.
  - `height: number` (optional for planes).
- `parentId?: string` – parent object/group id.
- `style?`:
  - `fill?: string` – fill color (e.g. `#d9c3a5`).
  - `stroke?: string`.
  - `opacity?: number`.
- `label?: string`.
- `sourceRef?: { lineStart: number; lineEnd: number }` – mapping back to Markdown.

### 4.2 Editing Model

- Scene model is **authoritative at runtime**.
- Markdown is:
  - Import format (initial load / refresh).
  - Export format (canonical save).
- Visual changes (dragging, inspector edits) update the scene model and can be written back to Markdown when supported.

---

## 5. Markdown Dialect – v1 (Draft)

Goal: Keep the Markdown human-friendly but constrained enough to be parsed reliably.

### 5.1 Overall Structure

- Top-level headings (`#`) can represent high-level entities (e.g. building, floor).
- A fenced code block with a custom language (e.g. `iso`) defines the actual scene objects.

**Example:**

```markdown
# Apartment

Some description here.

```iso
units m

object room kitchen
  pos 0 0 0
  size 4 3 2.4
  color #d9c3a5

object box island
  pos 1 1 0
  size 1.8 0.9 0.9
  color #8b5a2b
  parent kitchen
```
```

### 5.2 Draft Grammar for `iso` Block

- `units <m|cm|grid>`
- `object room <name>`
  - `pos <x> <y> <z>`
  - `size <width> <depth> <height>`
  - `color <hex>`
- `object box <name>`
  - `pos <x> <y> <z>`
  - `size <width> <depth> <height>`
  - `color <hex>`
  - `parent <name-or-id>`
- `object plane <name>`
  - `pos <x> <y> <z>`
  - `size <width> <depth>`
  - `color <hex>`

Notes:
- Names should be unique within a scene (or we introduce an explicit `id` field).
- Values default to reasonable numbers if omitted (with warnings).

---

## 6. System Architecture (High-Level)

### 6.1 Layers

1. **Source Layer**
   - Owns raw Markdown text.
   - Provides file load/save.
   - Debounces edits before parsing.

2. **Parsing Layer**
   - Uses a Markdown parser to:
     - Identify `iso` fenced blocks.
     - Extract block contents and source positions.
   - Parses the `iso` DSL into an intermediate representation:
     - Scene-level settings (units, global defaults).
     - Object declarations.

3. **Validation & Normalization Layer**
   - Converts the intermediate representation into the typed Scene model.
   - Applies defaults (e.g. default size, color).
   - Validates:
     - Required fields present.
     - Numeric values are in expected ranges.
     - Parent references are resolvable.
   - Produces:
     - `Scene` instance.
     - List of warnings/errors with source references.

4. **Rendering Layer**
   - Consumes `Scene` objects and renders them as SVG with isometric projection.
   - Manages:
     - SVG root.
     - Groups per object.
     - Layering and z-order.
     - Styling.

5. **Interaction Layer**
   - Handles:
     - Selection and hover.
     - Dragging objects and groups.
     - Snap-to-grid logic.
     - Keyboard nudging (optional for v1).
   - Emits updates back to the Scene model.

6. **Inspector & UI Layer**
   - Shows selected object info.
   - Allows direct editing of properties (position, size, color, name).
   - Hooks into:
     - Scene model for reading values.
     - Validation for updating and re-rendering.

7. **Export Layer**
   - Generates:
     - Canonical `iso` fenced block from Scene model.
     - Full Markdown document (embedding the block).
     - Scene JSON.
     - SVG markup.

---

## 7. UI Layout (Initial Draft)

- **Left pane**: Markdown editor
  - Plain text editor with syntax highlighting (later).
  - Shows parse/validation warnings inline or in a list.

- **Center pane**: Isometric SVG viewport
  - Pan and zoom.
  - Object selection and dragging.
  - Optional grid rendering.

- **Right pane**: Inspector and details
  - Selected object properties:
    - Name, kind.
    - Position.
    - Size.
    - Style (color).
  - Buttons:
    - “Apply to Markdown” / “Update source”.
    - “Focus object” (center view).

- **Bottom bar** (optional for v1):
  - Parse/validation error list.
  - Status information (units, object count).

---

## 8. Editing and Round-Trip Behavior

### 8.1 Source → Scene

- After user changes Markdown:
  - Debounced parse.
  - If parse succeeds:
    - Update Scene model.
    - Re-render SVG.
  - If parse fails:
    - Keep last valid Scene.
    - Show errors and highlight problematic lines.

### 8.2 Scene → Source

- After user drags or edits via inspector:
  - Scene model is updated immediately.
  - The UI offers a way to:
    - Regenerate canonical `iso` block from current Scene.
    - Replace or update the corresponding fenced block in the Markdown.
- Potentially:
  - Ask confirmation when overwriting user-written formatting.

---

## 9. Constraints and Assumptions

- The tool runs in a modern browser environment (desktop-first).
- No server-side processing required for core features in v1.
- Markdown files are assumed to be reasonably small (e.g. under a few thousand lines).
- Performance requirement:
  - Interactive feedback while dragging objects.
  - Re-rendering should feel immediate for scenes up to a certain object count (to be determined during prototyping).

---

## 10. Risks and Open Questions

- **Markdown dialect evolution**
  - How stable should the `iso` grammar be in v1?
  - How will we handle breaking changes later?
- **Round-trip fidelity**
  - How much of the original Markdown formatting must be preserved?
  - Do we allow “prettifying” the `iso` block on save?
- **Selection of primitives**
  - Are box/plane/room enough for early use cases?
  - When to introduce additional primitives (cylinders, custom shapes)?
- **Interaction complexity**
  - How far should drag interactions go in v1 (single-object only vs. multi-select, group drag)?
- **Error UX**
  - Best way to show users where a DSL error is in the Markdown and how to fix it.

---

## 11. Roadmap (High-Level)

1. **Phase 1 – Prototype**
   - Minimal `iso` grammar.
   - Parse a single fenced block.
   - Scene model with box objects only.
   - Basic SVG isometric rendering.
   - Dragging a single object.
   - Export SVG.

2. **Phase 2 – Editor**
   - Multi-object scenes, grouping, labels.
   - Snap-to-grid and basic inspector.
   - Scene → Markdown canonical export.
   - Basic error reporting.

3. **Phase 3 – Refinement**
   - Extended DSL features (planes, rooms, materials).
   - Undo/redo and better selection.
   - Scrollable UI panes, better layout.
   - Performance tuning and limits.

4. **Phase 4 – Advanced Features (Future)**
   - Connectors and relationships.
   - Component library / reusable templates.
   - 2D / isometric toggle.
   - Collaboration features.

---