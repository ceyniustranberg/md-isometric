import { EditorState, StateEffect, StateField, type Extension } from '@codemirror/state'
import { EditorView, keymap, Decoration, type DecorationSet } from '@codemirror/view'
import { defaultKeymap, historyKeymap, history } from '@codemirror/commands'
import { lineNumbers, highlightActiveLineGutter, highlightSpecialChars, drawSelection, dropCursor, rectangularSelection, crosshairCursor, highlightActiveLine } from '@codemirror/view'
import { bracketMatching, foldKeymap } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'
import { lintKeymap, linter, type Diagnostic as CMDiagnostic } from '@codemirror/lint'
import type { Diagnostic } from '../types.js'

// ── Source highlight decoration ───────────────────────────────────────────────

const setHighlight = StateEffect.define<{ from: number; to: number } | null>()

const highlightField = StateField.define<DecorationSet>({
  create() { return Decoration.none },
  update(deco, tr) {
    for (const e of tr.effects) {
      if (e.is(setHighlight)) {
        if (e.value === null) return Decoration.none
        const { from, to } = e.value
        return Decoration.set([
          Decoration.mark({ class: 'cm-source-highlight' }).range(from, to),
        ])
      }
    }
    // Map decorations through document changes
    return deco.map(tr.changes)
  },
  provide: f => EditorView.decorations.from(f),
})

// ── Lint helpers ──────────────────────────────────────────────────────────────

function diagnosticsToLint(diagnostics: Diagnostic[], doc: string): CMDiagnostic[] {
  return diagnostics
    .filter(d => d.sourceRef)
    .map(d => {
      const lines = doc.split('\n')
      let from = 0
      for (let i = 0; i < (d.sourceRef!.lineStart - 1); i++) {
        from += (lines[i]?.length ?? 0) + 1
      }
      const lineLen = lines[d.sourceRef!.lineStart - 1]?.length ?? 0
      return { from, to: from + lineLen, severity: d.severity, message: d.message }
    })
}

// ── Offset helpers ────────────────────────────────────────────────────────────

/** Convert 1-based line number to a document character offset. */
function lineToOffset(doc: string, line: number): number {
  const lines = doc.split('\n')
  let offset = 0
  for (let i = 0; i < line - 1; i++) offset += (lines[i]?.length ?? 0) + 1
  return offset
}

// ── createEditor ──────────────────────────────────────────────────────────────

export function createEditor(
  parent: HTMLElement,
  initialDoc: string,
  onChange: (doc: string) => void,
): {
  view: EditorView
  setDiagnostics: (diags: Diagnostic[]) => void
  highlightLines: (lineStart: number, lineEnd: number) => void
  clearHighlight: () => void
} {
  let _diagnostics: Diagnostic[] = []

  const lintSource = linter((view) => {
    return diagnosticsToLint(_diagnostics, view.state.doc.toString())
  })

  const extensions: Extension[] = [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    drawSelection(),
    dropCursor(),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    bracketMatching(),
    markdown(),
    highlightField,
    lintSource,
    keymap.of([
      ...defaultKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...lintKeymap,
    ]),
    EditorView.updateListener.of(update => {
      if (update.docChanged) onChange(update.state.doc.toString())
    }),
    EditorView.theme({
      '&': {
        height: '100%',
        fontSize: '13px',
        background: '#151515',
        color: '#d0d0d0',
      },
      '.cm-scroller':         { overflow: 'auto', fontFamily: 'ui-monospace, monospace' },
      '.cm-content':          { caretColor: '#ffffff', padding: '8px 0' },
      '.cm-line':             { padding: '0 12px' },
      '.cm-activeLine':       { background: '#1c1c1c' },
      '.cm-gutters':          { background: '#151515', color: '#333', border: 'none' },
      '.cm-activeLineGutter': { background: '#1c1c1c' },
      '.cm-cursor':           { borderLeftColor: '#ffffff' },
      '.cm-selectionBackground, ::selection': { background: '#2a2a2a !important' },
      '.cm-foldGutter':       { color: '#333' },
      // Source highlight for selected object
      '.cm-source-highlight': { background: '#2a2a2a', borderLeft: '2px solid #555555' },
    }, { dark: true }),
  ]

  const state = EditorState.create({ doc: initialDoc, extensions })
  const view = new EditorView({ state, parent })

  return {
    view,

    setDiagnostics(diags: Diagnostic[]) {
      _diagnostics = diags
      view.dispatch({})
    },

    highlightLines(lineStart: number, lineEnd: number) {
      const doc = view.state.doc.toString()
      const from = lineToOffset(doc, lineStart)
      // to = end of the last line (before its newline)
      const lines = doc.split('\n')
      let to = from
      for (let i = lineStart - 1; i < lineEnd; i++) {
        to += (lines[i]?.length ?? 0) + 1
      }
      to = Math.min(to, doc.length)

      view.dispatch({
        effects: [setHighlight.of({ from, to })],
      })

      // Scroll the first line into view
      view.dispatch({
        effects: EditorView.scrollIntoView(from, { y: 'nearest', yMargin: 60 }),
      })
    },

    clearHighlight() {
      view.dispatch({ effects: [setHighlight.of(null)] })
    },
  }
}
