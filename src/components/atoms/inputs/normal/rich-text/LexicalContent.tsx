import { FC, JSX, memo, useEffect, useRef, useState } from "react";
import styles from "./LexicalContent.module.scss";
import { AutoFocusPlugin } from "@lexical/react/LexicalAutoFocusPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import ToolbarPlugin from "./plugins/ToolbarPlugin";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import MyOnChangePlugin from "./plugins/OnChangePlugin";
import FlexElement, { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import { EditorState, LexicalEditor } from "lexical";

export type TypeLexicalContent = {
  onChange: (state: EditorState, editor: LexicalEditor) => void;
  placeHolder?: string | JSX.Element;
  /** Accessible name of the editable area (when there is no visible label). */
  editorAriaLabel?: string;
  /** id(s) of the element(s) labelling the editable area. */
  editorAriaLabelledBy?: string;
  editorAriaDescribedBy?: string;
  /** Focus the editor on mount (default true, the previous behaviour). */
  autoFocus?: boolean;
} & TypeFlexElement;

const LexicalContent: FC<TypeLexicalContent> = memo(
  ({
    onChange,
    placeHolder,
    editorAriaLabel,
    editorAriaLabelledBy,
    editorAriaDescribedBy,
    autoFocus = true,
    ...props
  }) => {
  const [editor] = useLexicalComposerContext();
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [placeHolderTop, setPlaceHolderTop] = useState(0);

  useEffect(() => {
    if (!toolbarRef.current) return;
    setPlaceHolderTop(toolbarRef.current.clientHeight);
  }, [toolbarRef.current?.clientHeight, toolbarRef.current?.offsetHeight]);

  return (
    <FlexElement
      direction="vertical"
      dimensionX={"fill"}
      alignment="leftTop"
      {...props}
    >
      <div className={styles.editorContainer}>
        <ToolbarPlugin editor={editor} toolbarRef={toolbarRef} />
        <RichTextPlugin
          contentEditable={
            <ContentEditable
              className={styles.editableContent}
              role="textbox"
              ariaMultiline
              ariaLabel={editorAriaLabelledBy ? undefined : (editorAriaLabel ?? "Rich text editor")}
              ariaLabelledBy={editorAriaLabelledBy}
              ariaDescribedBy={editorAriaDescribedBy}
            />
          }
          placeholder={
            placeHolder && (
              <div className={styles.placeholder} style={{ top: placeHolderTop }}>
                {placeHolder}
              </div>
            )
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        <MyOnChangePlugin onChange={onChange} />
        <HistoryPlugin />
        {autoFocus && <AutoFocusPlugin />}
      </div>
    </FlexElement>
  );
  }
);

export default LexicalContent;
