import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { EditorState, Prec } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { lean } from "@exercism/codemirror-lang-lean";

/**
 * The proof editor. Two faces of the same component:
 * - `rich`: CodeMirror 6 with Lean highlighting. Tab is deliberately not bound to indent,
 *   so focus always leaves the editor with Tab (no keyboard trap); Ctrl/⌘+Enter checks.
 * - `plain`: a plain <textarea>, for readers that work better with one.
 * IME composition is reported through `onComposingChange` so auto-check never fires mid-input.
 */
export interface EditorHandle {
  insertText(text: string): void;
  focus(): void;
}

export interface EditorProps {
  value: string;
  onChange(value: string): void;
  onCheck(): void;
  onComposingChange?(composing: boolean): void;
  mode: "rich" | "plain";
  fontScale: number;
  labelId: string;
  ariaLabel: string;
}

export const Editor = forwardRef<EditorHandle, EditorProps>(function Editor(
  props,
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const viewRef = useRef<EditorView | undefined>(undefined);
  const propsRef = useRef(props);
  propsRef.current = props;

  useImperativeHandle(ref, () => ({
    insertText(text) {
      if (propsRef.current.mode === "rich" && viewRef.current) {
        const view = viewRef.current;
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
        });
        view.focus();
        return;
      }
      const area = areaRef.current;
      if (!area) return;
      const { selectionStart: from, selectionEnd: to } = area;
      area.setRangeText(text, from ?? area.value.length, to ?? area.value.length, "end");
      propsRef.current.onChange(area.value);
      requestAnimationFrame(() => {
        area.focus();
        const caret = (from ?? area.value.length) + text.length;
        area.setSelectionRange(caret, caret);
      });
    },
    focus() {
      if (propsRef.current.mode === "rich") viewRef.current?.focus();
      else areaRef.current?.focus();
    },
  }));

  // Create the CodeMirror view once (rich mode / switching to it).
  useEffect(() => {
    if (props.mode !== "rich" || !hostRef.current || viewRef.current) return;
    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: propsRef.current.value,
        extensions: [
          history(),
          lean(),
          Prec.highest(
            keymap.of([
              {
                key: "Mod-Enter",
                run: () => {
                  propsRef.current.onCheck();
                  return true;
                },
              },
            ]),
          ),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              propsRef.current.onChange(update.state.doc.toString());
            }
          }),
          EditorView.contentAttributes.of({
            "aria-label": propsRef.current.ariaLabel,
            "aria-labelledby": propsRef.current.labelId,
          }),
          EditorView.theme({
            "&": { fontSize: "1em", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" },
            ".cm-content": { padding: "0.6em 0.7em", minHeight: "9em" },
            ".cm-scroller": { overflow: "auto" },
          }),
        ],
      }),
    });
    viewRef.current = view;
    const start = () => propsRef.current.onComposingChange?.(true);
    const end = () => propsRef.current.onComposingChange?.(false);
    view.dom.addEventListener("compositionstart", start);
    view.dom.addEventListener("compositionend", end);
    return () => {
      view.dom.removeEventListener("compositionstart", start);
      view.dom.removeEventListener("compositionend", end);
      view.destroy();
      viewRef.current = undefined;
    };
  }, [props.mode]);

  // External edits (problem switch, answer reveal, import) flow into the view.
  useEffect(() => {
    const view = viewRef.current;
    if (!view || props.mode !== "rich") return;
    const current = view.state.doc.toString();
    if (current !== props.value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: props.value },
      });
    }
  }, [props.value, props.mode]);

  const fontSize = `${(props.fontScale * 16).toFixed(1)}px`;
  if (props.mode === "plain") {
    return (
      <textarea
        id="proof-textarea"
        ref={areaRef}
        className="editor-plain"
        style={{ fontSize }}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            props.onCheck();
          }
        }}
        onCompositionStart={() => props.onComposingChange?.(true)}
        onCompositionEnd={() => props.onComposingChange?.(false)}
        aria-labelledby={props.labelId}
        aria-label={props.ariaLabel}
        aria-multiline="true"
        rows={8}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />
    );
  }
  return <div ref={hostRef} className="editor-rich" style={{ fontSize }} />;
});
